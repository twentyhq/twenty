import {
  type GetFunctionCommandOutput,
  UpdateFunctionCodeCommand,
  UpdateFunctionConfigurationCommand,
} from '@aws-sdk/client-lambda';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { LAMBDA_EXECUTOR_DESCRIPTION_PREFIX } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/lambda-executor-description-prefix.constant';
import { type LambdaAwsClientService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-aws-client.service';
import { LambdaExecutorManagerService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-executor-manager.service';
import { type LambdaLayerManagerService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-layer-manager.service';
import { type ExecutableFlatLogicFunction } from 'src/engine/core-modules/logic-function/logic-function-drivers/types/executable-flat-logic-function.type';
import { getExecutorChecksum } from 'src/engine/core-modules/logic-function/logic-function-drivers/utils/get-executor-checksum';
import { type LogicFunctionResourceService } from 'src/engine/core-modules/logic-function/logic-function-resource/logic-function-resource.service';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

jest.mock(
  'src/engine/core-modules/logic-function/logic-function-drivers/utils/create-zip-file',
  () => ({
    createZipFile: async (_sourceDir: string, outPath: string) =>
      jest.requireActual('fs/promises').writeFile(outPath, 'zip'),
  }),
);

const FLAT_LOGIC_FUNCTION = {
  id: 'logic-function-id',
  workspaceId: 'workspace-id',
  runtime: 'nodejs22.x',
} as ExecutableFlatLogicFunction;

const FLAT_APPLICATION = {
  id: 'application-id',
  isSdkLayerStale: false,
  sdkClientCoreChecksum: null,
} as FlatApplication;

const buildLambdaExecutor = ({
  description,
  tags = {},
}: {
  description?: string;
  tags?: Record<string, string>;
}): GetFunctionCommandOutput => ({
  Configuration: {
    State: 'Active',
    FunctionArn: 'arn:aws:lambda:eu-west-1:000000000000:function:executor',
    Description: description,
  },
  Tags: tags,
  $metadata: {},
});

const createExecutorManager = (lambdaExecutor: GetFunctionCommandOutput) => {
  const send = jest.fn().mockResolvedValue({
    FunctionArn: lambdaExecutor.Configuration?.FunctionArn,
  });

  const awsClient = {
    getFunction: jest.fn().mockResolvedValue(lambdaExecutor),
    getLambdaClient: jest.fn().mockResolvedValue({ send }),
    waitFunctionUpdated: jest.fn().mockResolvedValue(undefined),
    clearFunctionCache: jest.fn().mockResolvedValue(undefined),
  } as unknown as LambdaAwsClientService;

  const layerManager = {
    hasExpectedLayers: jest.fn().mockResolvedValue(true),
    ensureDepsLayer: jest.fn().mockResolvedValue('deps-layer-arn'),
    ensureSdkLayer: jest.fn().mockResolvedValue('sdk-layer-arn'),
  } as unknown as LambdaLayerManagerService;

  const cacheLockService = {
    withLock: (callback: () => Promise<void>) => callback(),
  } as unknown as CacheLockService;

  const workspaceCacheService = {
    getOrRecompute: jest
      .fn()
      .mockResolvedValue({ flatApplicationMaps: { byId: {} } }),
  } as unknown as WorkspaceCacheService;

  const executorManager = new LambdaExecutorManagerService(
    { lambdaRole: 'role' },
    awsClient,
    layerManager,
    cacheLockService,
    {} as LogicFunctionResourceService,
    workspaceCacheService,
  );

  return { executorManager, send };
};

const sentCommandsOfType = <TCommand>({
  send,
  commandType,
}: {
  send: jest.Mock;
  commandType: new (...args: never[]) => TCommand;
}): TCommand[] =>
  send.mock.calls
    .map(([command]) => command)
    .filter((command): command is TCommand => command instanceof commandType);

describe('LambdaExecutorManagerService', () => {
  let currentDescription: string;

  beforeAll(async () => {
    currentDescription = `${LAMBDA_EXECUTOR_DESCRIPTION_PREFIX}${await getExecutorChecksum()}`;
  });

  it('redeploys the executor of a function deployed before the current one', async () => {
    const { executorManager, send } = createExecutorManager(
      buildLambdaExecutor({}),
    );

    await executorManager.buildExecutor({
      flatLogicFunction: FLAT_LOGIC_FUNCTION,
      flatApplication: FLAT_APPLICATION,
    });

    expect(
      sentCommandsOfType({ send, commandType: UpdateFunctionCodeCommand }),
    ).toHaveLength(1);
    expect(
      sentCommandsOfType({
        send,
        commandType: UpdateFunctionConfigurationCommand,
      }).map((command) => command.input.Description),
    ).toEqual([currentDescription]);
  });

  it('leaves a function that runs the current executor as it is', async () => {
    const { executorManager, send } = createExecutorManager(
      buildLambdaExecutor({ description: currentDescription }),
    );

    await executorManager.buildExecutor({
      flatLogicFunction: FLAT_LOGIC_FUNCTION,
      flatApplication: FLAT_APPLICATION,
    });

    expect(send).not.toHaveBeenCalled();
  });

  it('leaves the executor of a prebuilt function to its next bundle install', async () => {
    const { executorManager, send } = createExecutorManager(
      buildLambdaExecutor({ tags: { 'twenty:bundle-checksum': 'checksum' } }),
    );

    await executorManager.buildExecutor({
      flatLogicFunction: FLAT_LOGIC_FUNCTION,
      flatApplication: FLAT_APPLICATION,
    });

    expect(send).not.toHaveBeenCalled();
    await expect(
      executorManager.getInstalledBundleChecksum(FLAT_LOGIC_FUNCTION),
    ).resolves.toBeNull();
  });

  it('reports the installed bundle once the executor is current', async () => {
    const { executorManager } = createExecutorManager(
      buildLambdaExecutor({
        description: currentDescription,
        tags: { 'twenty:bundle-checksum': 'checksum' },
      }),
    );

    await expect(
      executorManager.getInstalledBundleChecksum(FLAT_LOGIC_FUNCTION),
    ).resolves.toBe('checksum');
  });
});
