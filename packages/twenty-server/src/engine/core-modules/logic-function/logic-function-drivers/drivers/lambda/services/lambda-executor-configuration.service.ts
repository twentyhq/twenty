import {
  type GetFunctionCommandOutput,
  UpdateFunctionConfigurationCommand,
} from '@aws-sdk/client-lambda';
import { Logger } from '@nestjs/common';
import { isDefined } from 'twenty-shared/utils';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import {
  EXECUTOR_LAMBDA_MEMORY_MB,
  EXECUTOR_LAMBDA_TIMEOUT_SECONDS,
  LAMBDA_SDK_CLIENT_CHECKSUM_TAG,
} from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/lambda-driver.constant';
import { type LambdaAwsClientService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-aws-client.service';
import { type LambdaLayerManagerService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-layer-manager.service';
import { type LambdaExecutorContext } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-executor-context.type';
import { getLambdaExecutorFunctionName } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-lambda-executor-function-name.util';
import { LOGIC_FUNCTION_RUNTIME } from 'src/engine/metadata-modules/logic-function/logic-function.entity';
import {
  LogicFunctionException,
  LogicFunctionExceptionCode,
} from 'src/engine/metadata-modules/logic-function/logic-function.exception';

export class LambdaExecutorConfigurationService {
  private readonly logger = new Logger(LambdaExecutorConfigurationService.name);

  constructor(
    private readonly awsClient: LambdaAwsClientService,
    private readonly layerManager: LambdaLayerManagerService,
  ) {}

  async isConfigured({
    flatApplication,
    lambdaExecutor,
  }: {
    flatApplication: FlatApplication;
    lambdaExecutor: GetFunctionCommandOutput;
  }): Promise<boolean> {
    return (
      lambdaExecutor.Configuration?.State === 'Active' &&
      lambdaExecutor.Configuration?.Runtime === LOGIC_FUNCTION_RUNTIME &&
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

  async update(context: LambdaExecutorContext): Promise<void> {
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
      }),
    );
    await this.awsClient.waitFunctionUpdated(functionName);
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
