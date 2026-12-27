import {
  type GetFunctionCommandOutput,
  type LastUpdateStatus,
} from '@aws-sdk/client-lambda';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { EXECUTOR_LAMBDA_MEMORY_MB } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/lambda-driver.constant';
import { type LambdaAwsClientService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-aws-client.service';
import { LambdaExecutorConfigurationService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-executor-configuration.service';
import { type LambdaLayerManagerService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-layer-manager.service';
import { LOGIC_FUNCTION_RUNTIME } from 'src/engine/metadata-modules/logic-function/logic-function.entity';

const VPC_CONFIG = { subnetIds: ['subnet-0a1'], securityGroupIds: ['sg-0c3'] };

const buildLambdaExecutor = ({
  isInVpc,
  lastUpdateStatus,
  memorySize = EXECUTOR_LAMBDA_MEMORY_MB,
}: {
  isInVpc: boolean;
  lastUpdateStatus: LastUpdateStatus;
  memorySize?: number;
}): GetFunctionCommandOutput => ({
  Configuration: {
    State: 'Active',
    LastUpdateStatus: lastUpdateStatus,
    Runtime: LOGIC_FUNCTION_RUNTIME,
    MemorySize: memorySize,
    VpcConfig: isInVpc
      ? {
          SubnetIds: VPC_CONFIG.subnetIds,
          SecurityGroupIds: VPC_CONFIG.securityGroupIds,
        }
      : { SubnetIds: [], SecurityGroupIds: [] },
  },
  $metadata: {},
});

describe('LambdaExecutorConfigurationService.isConfigured', () => {
  const executorConfiguration = new LambdaExecutorConfigurationService(
    {} as LambdaAwsClientService,
    {
      hasExpectedLayers: async () => true,
    } as unknown as LambdaLayerManagerService,
    VPC_CONFIG,
  );

  it.each([
    [true, true, 'Successful', true],
    [true, true, 'InProgress', false],
    [true, false, 'Successful', false],
    [false, false, 'Successful', true],
    [false, true, 'Successful', false],
    [false, false, 'InProgress', false],
    [true, true, 'Failed', false],
    [false, false, 'Failed', false],
  ] as const)(
    'with a proxied run %s, a function in the VPC %s and its last update %s is configured: %s',
    async (isEgressProxied, isInVpc, lastUpdateStatus, isConfigured) => {
      expect(
        await executorConfiguration.isConfigured({
          flatApplication: { isSdkLayerStale: false } as FlatApplication,
          lambdaExecutor: buildLambdaExecutor({ isInVpc, lastUpdateStatus }),
          isEgressProxied,
        }),
      ).toBe(isConfigured);
    },
  );

  it('is not configured when deployed with another memory size', async () => {
    expect(
      await executorConfiguration.isConfigured({
        flatApplication: { isSdkLayerStale: false } as FlatApplication,
        lambdaExecutor: buildLambdaExecutor({
          isInVpc: false,
          lastUpdateStatus: 'Successful',
          memorySize: EXECUTOR_LAMBDA_MEMORY_MB / 2,
        }),
        isEgressProxied: false,
      }),
    ).toBe(false);
  });
});
