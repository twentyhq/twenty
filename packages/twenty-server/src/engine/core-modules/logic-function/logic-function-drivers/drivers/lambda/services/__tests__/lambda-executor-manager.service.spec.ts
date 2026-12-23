import { type GetFunctionCommandOutput } from '@aws-sdk/client-lambda';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { type CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import {
  LAMBDA_EXECUTOR_VERSION,
  LAMBDA_EXECUTOR_VERSION_TAG,
  LAMBDA_PREBUILT_BUNDLE_CHECKSUM_TAG,
  LAMBDA_SDK_CLIENT_CHECKSUM_TAG,
} from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/lambda-driver.constant';
import { type LambdaAwsClientService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-aws-client.service';
import { LambdaExecutorCodeService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-executor-code.service';
import { LambdaExecutorConfigurationService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-executor-configuration.service';
import { LambdaExecutorManagerService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-executor-manager.service';
import { LambdaLayerManagerService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-layer-manager.service';
import { type LambdaToolFunctionsService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-tool-functions.service';
import { getLambdaDepsLayerName } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-lambda-deps-layer-name.util';
import { getLambdaSdkLayerName } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-lambda-sdk-layer-name.util';
import { type LogicFunctionResourceService } from 'src/engine/core-modules/logic-function/logic-function-resource/logic-function-resource.service';
import { type ApplicationDependencyFilesService } from 'src/engine/core-modules/application/application-package/application-dependency-files.service';
import { type SdkClientArchiveService } from 'src/engine/core-modules/sdk-client/sdk-client-archive.service';
import {
  LOGIC_FUNCTION_RUNTIME,
  LogicFunctionExecutionMode,
} from 'src/engine/metadata-modules/logic-function/logic-function.entity';
import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const RESOURCE_NAMESPACE = 'namespace';
const LAYER_ARN_PREFIX = 'arn:aws:lambda:eu-west-1:123456789012:layer';

const buildFlatApplication = (
  overrides: Partial<FlatApplication> = {},
): FlatApplication =>
  ({
    id: 'application-id',
    workspaceId: 'workspace-id',
    universalIdentifier: 'application-universal-identifier',
    yarnLockChecksum: 'yarn-lock-checksum',
    sdkClientCoreChecksum: 'current-sdk-client',
    isSdkLayerStale: false,
    ...overrides,
  }) as FlatApplication;

const buildInstalledExecutor = (): GetFunctionCommandOutput => ({
  Configuration: {
    State: 'Active',
    LastUpdateStatus: 'Successful',
    Runtime: LOGIC_FUNCTION_RUNTIME,
    Layers: [
      {
        Arn: `${LAYER_ARN_PREFIX}:${getLambdaDepsLayerName({ flatApplication: buildFlatApplication(), namespace: RESOURCE_NAMESPACE })}:1`,
      },
      {
        Arn: `${LAYER_ARN_PREFIX}:${getLambdaSdkLayerName({
          workspaceId: 'workspace-id',
          applicationUniversalIdentifier: 'application-universal-identifier',
        })}:1`,
      },
    ],
  },
  Tags: {
    [LAMBDA_EXECUTOR_VERSION_TAG]: String(LAMBDA_EXECUTOR_VERSION),
    [LAMBDA_PREBUILT_BUNDLE_CHECKSUM_TAG]: 'installed-bundle',
    [LAMBDA_SDK_CLIENT_CHECKSUM_TAG]: 'previous-sdk-client',
  },
  $metadata: {},
});

describe('LambdaExecutorManagerService.ensureExecutorUpToDate', () => {
  const updateConfiguration = jest.fn();
  const uploadCode = jest.fn();

  const ensureExecutorUpToDate = async ({
    flatLogicFunction,
    flatApplication,
  }: {
    flatLogicFunction: Pick<
      FlatLogicFunction,
      'executionMode' | 'usesSdkClientCore' | 'checksum'
    >;
    flatApplication: FlatApplication;
  }) => {
    const awsClient = {
      getFunction: async () => buildInstalledExecutor(),
      clearFunctionCache: async () => undefined,
      getLambdaClient: async () => ({ send: async () => ({}) }),
    } as unknown as LambdaAwsClientService;
    const workspaceCacheService = {
      getOrRecompute: async () => ({
        flatApplicationMaps: {
          byId: { [flatApplication.id]: flatApplication },
        },
      }),
    } as unknown as WorkspaceCacheService;
    const cacheLockService = {
      withLock: async (callback: () => Promise<unknown>) => callback(),
    } as unknown as CacheLockService;

    const executorConfiguration = new LambdaExecutorConfigurationService(
      awsClient,
      new LambdaLayerManagerService(
        { layerBucket: 'layer-bucket', resourceNamespace: RESOURCE_NAMESPACE },
        awsClient,
        {} as LambdaToolFunctionsService,
        {} as ApplicationDependencyFilesService,
        {} as SdkClientArchiveService,
        cacheLockService,
        workspaceCacheService,
        { get: async () => undefined } as unknown as CoreEntityCacheService,
      ),
    );
    const executorCode = new LambdaExecutorCodeService(
      awsClient,
      {} as LogicFunctionResourceService,
    );

    jest
      .spyOn(executorConfiguration, 'update')
      .mockImplementation(updateConfiguration);
    jest.spyOn(executorCode, 'buildZip').mockResolvedValue(new Uint8Array());
    jest.spyOn(executorCode, 'upload').mockImplementation(uploadCode);

    await new LambdaExecutorManagerService(
      { lambdaRole: 'lambda-role' },
      awsClient,
      executorConfiguration,
      executorCode,
      cacheLockService,
      workspaceCacheService,
    ).ensureExecutorUpToDate({
      flatLogicFunction: {
        id: 'logic-function-id',
        workspaceId: 'workspace-id',
        ...flatLogicFunction,
      } as FlatLogicFunction,
      flatApplication,
      isEgressProxied: false,
    });
  };

  beforeEach(() => {
    updateConfiguration.mockReset();
    uploadCode.mockReset();
  });

  describe.each([
    {
      sdkClientState: 'its layer is stale',
      flatApplication: buildFlatApplication({ isSdkLayerStale: true }),
    },
    {
      sdkClientState: 'another function already rebuilt its layer',
      flatApplication: buildFlatApplication(),
    },
  ])(
    'when the SDK client was regenerated and $sdkClientState',
    ({ flatApplication }) => {
      it('leaves a prebuilt function that does not use the core client as is', async () => {
        await ensureExecutorUpToDate({
          flatLogicFunction: {
            executionMode: LogicFunctionExecutionMode.PREBUILT,
            usesSdkClientCore: false,
            checksum: 'installed-bundle',
          },
          flatApplication,
        });

        expect(updateConfiguration).not.toHaveBeenCalled();
        expect(uploadCode).not.toHaveBeenCalled();
      });

      it.each([
        {
          description: 'uses the core client',
          executionMode: LogicFunctionExecutionMode.PREBUILT,
          usesSdkClientCore: true,
        },
        {
          description: 'was built before the flag existed',
          executionMode: LogicFunctionExecutionMode.PREBUILT,
          usesSdkClientCore: null,
        },
        {
          description: 'is live, whatever its flag says',
          executionMode: LogicFunctionExecutionMode.LIVE,
          usesSdkClientCore: false,
        },
      ])(
        'reconfigures a function that $description',
        async ({ executionMode, usesSdkClientCore }) => {
          await ensureExecutorUpToDate({
            flatLogicFunction: {
              executionMode,
              usesSdkClientCore,
              checksum: 'installed-bundle',
            },
            flatApplication,
          });

          expect(updateConfiguration).toHaveBeenCalledTimes(1);
          expect(uploadCode).not.toHaveBeenCalled();
        },
      );

      it('moves a function to the current client along with its new bundle', async () => {
        await ensureExecutorUpToDate({
          flatLogicFunction: {
            executionMode: LogicFunctionExecutionMode.PREBUILT,
            usesSdkClientCore: false,
            checksum: 'new-bundle',
          },
          flatApplication,
        });

        expect(updateConfiguration).toHaveBeenCalledTimes(1);
        expect(uploadCode).toHaveBeenCalledTimes(1);
      });
    },
  );
});
