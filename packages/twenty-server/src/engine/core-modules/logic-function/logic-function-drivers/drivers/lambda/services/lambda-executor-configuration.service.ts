import {
  type GetFunctionCommandOutput,
  UpdateFunctionConfigurationCommand,
  type VpcConfig,
  type VpcConfigResponse,
} from '@aws-sdk/client-lambda';
import { Logger } from '@nestjs/common';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import {
  EXECUTOR_CONFIGURATION_TIMEOUT_IN_SECONDS,
  EXECUTOR_LAMBDA_MEMORY_MB,
  EXECUTOR_LAMBDA_TIMEOUT_SECONDS,
  LAMBDA_SDK_CLIENT_CHECKSUM_TAG,
} from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/lambda-driver.constant';
import { type LambdaAwsClientService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-aws-client.service';
import { type LambdaLayerManagerService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-layer-manager.service';
import { type LambdaVpcConfig } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-driver.type';
import { type LambdaExecutorContext } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-executor-context.type';
import { getLambdaExecutorFunctionName } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-lambda-executor-function-name.util';
import { LOGIC_FUNCTION_RUNTIME } from 'src/engine/metadata-modules/logic-function/logic-function.entity';
import {
  LogicFunctionException,
  LogicFunctionExceptionCode,
} from 'src/engine/metadata-modules/logic-function/logic-function.exception';

const hasSameIds = (
  actualIds: string[] = [],
  expectedIds: string[] = [],
): boolean => {
  const actual = new Set(actualIds);
  const expected = new Set(expectedIds);

  return (
    actual.size === expected.size && [...expected].every((id) => actual.has(id))
  );
};

export class LambdaExecutorConfigurationService {
  private readonly logger = new Logger(LambdaExecutorConfigurationService.name);

  constructor(
    private readonly awsClient: LambdaAwsClientService,
    private readonly layerManager: LambdaLayerManagerService,
    private readonly vpcConfig?: LambdaVpcConfig,
  ) {}

  async isConfigured({
    flatApplication,
    lambdaExecutor,
    isEgressProxied,
  }: Pick<LambdaExecutorContext, 'flatApplication' | 'isEgressProxied'> & {
    lambdaExecutor: GetFunctionCommandOutput;
  }): Promise<boolean> {
    return (
      lambdaExecutor.Configuration?.State === 'Active' &&
      // Until an update completes, invokes run on the previous configuration, VPC included.
      lambdaExecutor.Configuration?.LastUpdateStatus !== 'InProgress' &&
      lambdaExecutor.Configuration?.Runtime === LOGIC_FUNCTION_RUNTIME &&
      this.isVpcConfigUpToDate({
        currentVpcConfig: lambdaExecutor.Configuration?.VpcConfig,
        isEgressProxied,
      }) &&
      !flatApplication.isSdkLayerStale &&
      (await this.layerManager.hasExpectedLayers({
        lambdaExecutor,
        flatApplication,
      }))
    );
  }

  getTags(flatApplication: FlatApplication): Record<string, string> {
    return isDefined(flatApplication.sdkClientCoreChecksum)
      ? {
          [LAMBDA_SDK_CLIENT_CHECKSUM_TAG]:
            flatApplication.sdkClientCoreChecksum,
        }
      : {};
  }

  // Only runs with an egress proxy token can reach the internet from the VPC.
  private getExpectedVpcConfig(
    isEgressProxied: boolean,
  ): LambdaVpcConfig | undefined {
    return isEgressProxied ? this.vpcConfig : undefined;
  }

  // Lambda keeps a function's VPC attachment when VpcConfig is omitted, so detaching needs empty lists.
  buildVpcConfig({
    isEgressProxied,
    currentVpcConfig,
  }: {
    isEgressProxied: boolean;
    currentVpcConfig?: VpcConfigResponse;
  }): VpcConfig | undefined {
    const expectedVpcConfig = this.getExpectedVpcConfig(isEgressProxied);

    if (isDefined(expectedVpcConfig)) {
      return {
        SubnetIds: expectedVpcConfig.subnetIds,
        SecurityGroupIds: expectedVpcConfig.securityGroupIds,
      };
    }

    return isNonEmptyArray(currentVpcConfig?.SubnetIds)
      ? { SubnetIds: [], SecurityGroupIds: [] }
      : undefined;
  }

  async update(
    context: LambdaExecutorContext,
    currentVpcConfig: VpcConfigResponse | undefined,
  ): Promise<void> {
    const functionName = getLambdaExecutorFunctionName(
      context.flatLogicFunction,
    );
    const { depsLayerArn, sdkLayerArn } = await this.ensureLayers(context);
    const lambdaClient = await this.awsClient.getLambdaClient();

    await lambdaClient.send(
      new UpdateFunctionConfigurationCommand({
        FunctionName: functionName,
        Layers: [depsLayerArn, sdkLayerArn],
        Runtime: LOGIC_FUNCTION_RUNTIME,
        Timeout: EXECUTOR_LAMBDA_TIMEOUT_SECONDS,
        MemorySize: EXECUTOR_LAMBDA_MEMORY_MB,
        VpcConfig: this.buildVpcConfig({
          isEgressProxied: context.isEgressProxied,
          currentVpcConfig,
        }),
      }),
    );
    // The cache still holds the previous configuration, which runs would otherwise invoke until the update ends.
    await this.awsClient.clearFunctionCache(functionName);
    await this.awsClient.waitFunctionUpdated(
      functionName,
      EXECUTOR_CONFIGURATION_TIMEOUT_IN_SECONDS,
    );
    // Updating an Inactive VPC function (idle 14 days) reactivates it: Pending until its network interfaces are back.
    await this.awsClient.waitFunctionActive(
      functionName,
      EXECUTOR_CONFIGURATION_TIMEOUT_IN_SECONDS,
    );
  }

  private isVpcConfigUpToDate({
    currentVpcConfig,
    isEgressProxied,
  }: {
    currentVpcConfig: VpcConfigResponse | undefined;
    isEgressProxied: boolean;
  }): boolean {
    const expectedVpcConfig = this.getExpectedVpcConfig(isEgressProxied);

    return (
      hasSameIds(currentVpcConfig?.SubnetIds, expectedVpcConfig?.subnetIds) &&
      hasSameIds(
        currentVpcConfig?.SecurityGroupIds,
        expectedVpcConfig?.securityGroupIds,
      )
    );
  }

  async ensureLayers({
    flatLogicFunction,
    flatApplication,
  }: LambdaExecutorContext): Promise<{
    depsLayerArn: string;
    sdkLayerArn: string;
  }> {
    let depsLayerArn: string;

    try {
      depsLayerArn = await this.layerManager.ensureDepsLayer(flatApplication);
    } catch (error) {
      if (
        error instanceof LogicFunctionException &&
        (error.code ===
          LogicFunctionExceptionCode.LOGIC_FUNCTION_DEPENDENCIES_SIZE_EXCEEDED ||
          error.code === LogicFunctionExceptionCode.LOGIC_FUNCTION_RATE_LIMITED)
      ) {
        throw error;
      }

      this.logger.error(
        `Failed to get dependency layer for function ${flatLogicFunction.id}: ${error instanceof Error ? error.message : String(error)}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw new LogicFunctionException(
        `Failed to get dependency layer for function '${flatLogicFunction.id}': ${error instanceof Error ? error.message : 'Unknown error'}`,
        LogicFunctionExceptionCode.LOGIC_FUNCTION_LAYER_BUILD_FAILED,
      );
    }

    let sdkLayerArn: string;

    try {
      sdkLayerArn = await this.layerManager.ensureSdkLayer(flatApplication);
    } catch (error) {
      if (
        error instanceof LogicFunctionException &&
        error.code === LogicFunctionExceptionCode.LOGIC_FUNCTION_RATE_LIMITED
      ) {
        throw error;
      }

      this.logger.error(
        `Failed to get SDK layer for function ${flatLogicFunction.id}: ${error instanceof Error ? error.message : String(error)}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw new LogicFunctionException(
        `Failed to get SDK layer for function '${flatLogicFunction.id}': ${error instanceof Error ? error.message : 'Unknown error'}`,
        LogicFunctionExceptionCode.LOGIC_FUNCTION_LAYER_BUILD_FAILED,
      );
    }

    return { depsLayerArn, sdkLayerArn };
  }
}
