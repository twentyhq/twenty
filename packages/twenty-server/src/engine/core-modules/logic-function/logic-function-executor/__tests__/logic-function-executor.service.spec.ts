import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { WorkspaceActivationStatus } from 'twenty-shared/workspace';

import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { ApplicationRegistrationVariableService } from 'src/engine/core-modules/application/application-registration-variable/application-registration-variable.service';
import { ApplicationStopService } from 'src/engine/core-modules/application/application-stop/application-stop.service';
import { ApplicationVariableEntityService } from 'src/engine/core-modules/application/application-variable/application-variable.service';
import { UserApplicationVariableValueService } from 'src/engine/core-modules/application/application-variable/user-application-variable-value.service';
import { ApplicationTokenService } from 'src/engine/core-modules/auth/token/services/application-token.service';
import { FileStorageDriverFactory } from 'src/engine/core-modules/file-storage/file-storage-driver.factory';
import { LogicFunctionDriverFactory } from 'src/engine/core-modules/logic-function/logic-function-drivers/logic-function-driver.factory';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { LogicFunctionExecutionThrottleService } from 'src/engine/core-modules/logic-function/logic-function-execution-throttle/logic-function-execution-throttle.service';
import { LogicFunctionExecutorService } from 'src/engine/core-modules/logic-function/logic-function-executor/logic-function-executor.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { type FlatWorkspace } from 'src/engine/core-modules/workspace/types/flat-workspace.type';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { LogicFunctionExceptionCode } from 'src/engine/metadata-modules/logic-function/logic-function.exception';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const FLAT_APPLICATION = {
  id: 'application-id',
  workspaceId: 'workspace-id',
  universalIdentifier: 'application-universal-identifier',
} as FlatApplication;

const createExecutorService = async ({
  isApplicationStopped = false,
  workspace = null,
}: {
  isApplicationStopped?: boolean;
  workspace?: Pick<FlatWorkspace, 'activationStatus' | 'deletedAt'> | null;
} = {}) => {
  const consumeToken = jest.fn().mockResolvedValue(false);

  const testingModule = await Test.createTestingModule({
    providers: [
      LogicFunctionExecutorService,
      {
        provide: ApplicationStopService,
        useValue: {
          isApplicationStopped: jest
            .fn()
            .mockResolvedValue(isApplicationStopped),
        },
      },
      {
        provide: CoreEntityCacheService,
        useValue: { get: jest.fn().mockResolvedValue(workspace) },
      },
      {
        provide: LogicFunctionExecutionThrottleService,
        useValue: { consumeToken },
      },
    ],
  })
    .useMocker(() => ({}))
    .compile();

  return {
    logicFunctionExecutorService: testingModule.get(
      LogicFunctionExecutorService,
    ),
    consumeToken,
  };
};

describe('LogicFunctionExecutorService.executeBuiltCode', () => {
  it('rejects a run of a stopped application without building its code', async () => {
    const { logicFunctionExecutorService } = await createExecutorService({
      isApplicationStopped: true,
    });

    const getBuiltHandlerPath = jest.fn();

    await expect(
      logicFunctionExecutorService.executeBuiltCode({
        workspaceId: 'workspace-id',
        flatApplication: FLAT_APPLICATION,
        getBuiltHandlerPath,
        payload: {},
      }),
    ).rejects.toMatchObject({
      code: LogicFunctionExceptionCode.LOGIC_FUNCTION_DISABLED,
    });

    expect(getBuiltHandlerPath).not.toHaveBeenCalled();
  });

  // Deleted workspaces and throttle ordering can't be observed on the shared integration seed workspaces.
  it.each([
    [
      'suspended',
      {
        activationStatus: WorkspaceActivationStatus.SUSPENDED,
        deletedAt: undefined,
      },
    ],
    [
      'inactive',
      {
        activationStatus: WorkspaceActivationStatus.INACTIVE,
        deletedAt: undefined,
      },
    ],
    ['deleted', null],
  ])(
    'rejects a run in a %s workspace before spending a throttle token',
    async (_, workspace) => {
      const { logicFunctionExecutorService, consumeToken } =
        await createExecutorService({ workspace });

      const getBuiltHandlerPath = jest.fn();

      await expect(
        logicFunctionExecutorService.executeBuiltCode({
          workspaceId: 'workspace-id',
          flatApplication: FLAT_APPLICATION,
          getBuiltHandlerPath,
          payload: {},
        }),
      ).rejects.toMatchObject({
        code: LogicFunctionExceptionCode.LOGIC_FUNCTION_WORKSPACE_SUSPENDED,
      });

      expect(consumeToken).not.toHaveBeenCalled();
      expect(getBuiltHandlerPath).not.toHaveBeenCalled();
    },
  );
});

describe('LogicFunctionExecutorService.warmUp', () => {
  const createWarmUpExecutorService = async ({
    isApplicationStopped = false,
    isApplicationStoppedAfterPreparation = isApplicationStopped,
    driverPrepare = jest.fn().mockResolvedValue(undefined),
    driverWarmUp = jest.fn().mockResolvedValue(undefined),
  }: {
    isApplicationStopped?: boolean;
    isApplicationStoppedAfterPreparation?: boolean;
    driverPrepare?: jest.Mock;
    driverWarmUp?: jest.Mock;
  } = {}) => {
    const flatLogicFunction = {
      id: 'logic-function-id',
      applicationId: FLAT_APPLICATION.id,
      deletedAt: null,
    };

    const testingModule = await Test.createTestingModule({
      providers: [
        LogicFunctionExecutorService,
        {
          provide: LogicFunctionDriverFactory,
          useValue: {
            getCurrentDriver: () => ({
              prepare: driverPrepare,
              warmUp: driverWarmUp,
            }),
          },
        },
        {
          provide: ApplicationStopService,
          useValue: {
            isApplicationStopped: jest
              .fn()
              .mockResolvedValueOnce(isApplicationStopped)
              .mockResolvedValue(isApplicationStoppedAfterPreparation),
          },
        },
        {
          provide: WorkspaceCacheService,
          useValue: {
            getOrRecompute: jest.fn().mockResolvedValue({
              flatLogicFunctionMaps: {
                byUniversalIdentifier: {
                  'logic-function-universal-identifier': flatLogicFunction,
                },
                universalIdentifierById: {
                  [flatLogicFunction.id]: 'logic-function-universal-identifier',
                },
              },
              flatApplicationMaps: {
                byId: { [FLAT_APPLICATION.id]: FLAT_APPLICATION },
              },
              flatApplicationVariableMaps: {},
              flatConnectionProviderMaps: {
                byUniversalIdentifier: {
                  'oauth-connection-provider-universal-identifier': {
                    universalIdentifier:
                      'oauth-connection-provider-universal-identifier',
                    applicationId: FLAT_APPLICATION.id,
                    oauthConfig: {
                      clientIdVariable: 'PROVIDER_CLIENT_ID',
                      clientSecretVariable: 'PROVIDER_CLIENT_SECRET',
                    },
                  },
                },
                universalIdentifiersByApplicationId: {
                  [FLAT_APPLICATION.id]: [
                    'oauth-connection-provider-universal-identifier',
                  ],
                },
              },
            }),
          },
        },
        {
          provide: ApplicationTokenService,
          useValue: {
            generateApplicationAccessToken: jest
              .fn()
              .mockResolvedValue({ token: 'application-access-token' }),
          },
        },
        {
          provide: TwentyConfigService,
          useValue: { get: jest.fn().mockReturnValue('https://twenty.test') },
        },
        {
          provide: getRepositoryToken(WorkspaceEntity),
          useValue: { findOne: jest.fn().mockResolvedValue(null) },
        },
        {
          provide: ApplicationRegistrationVariableService,
          useValue: {
            getServerEnvVariables: jest.fn().mockResolvedValue({
              PROVIDER_CLIENT_ID: 'client-id',
              PROVIDER_CLIENT_SECRET: 'client-secret',
            }),
          },
        },
        {
          provide: ApplicationVariableEntityService,
          useValue: {
            getServerEnvVariables: jest.fn().mockResolvedValue({
              MY_VARIABLE: 'value',
              PROVIDER_CLIENT_SECRET: 'workspace-value',
            }),
          },
        },
        {
          provide: UserApplicationVariableValueService,
          useValue: { getServerEnvVariables: jest.fn().mockResolvedValue({}) },
        },
        {
          provide: FileStorageDriverFactory,
          useValue: {
            getCurrentDriver: () => ({
              getPresignedUrlHostname: jest.fn().mockResolvedValue(null),
            }),
          },
        },
      ],
    })
      .useMocker(() => ({}))
      .compile();

    return {
      logicFunctionExecutorService: testingModule.get(
        LogicFunctionExecutorService,
      ),
      flatLogicFunction,
      driverPrepare,
      driverWarmUp,
    };
  };

  it('prepares the function, then warms it up with the variables a real execution would get', async () => {
    const {
      logicFunctionExecutorService,
      flatLogicFunction,
      driverPrepare,
      driverWarmUp,
    } = await createWarmUpExecutorService();

    await logicFunctionExecutorService.warmUp({
      workspaceId: 'workspace-id',
      logicFunctionId: 'logic-function-id',
    });

    expect(driverPrepare).toHaveBeenCalledWith({
      flatLogicFunction,
      flatApplication: FLAT_APPLICATION,
    });
    expect(driverWarmUp).toHaveBeenCalledWith({
      flatLogicFunction,
      env: expect.objectContaining({
        MY_VARIABLE: 'value',
        APPLICATION_ID: FLAT_APPLICATION.id,
      }),
    });
  });

  it("keeps the application's OAuth client secrets out of its environment", async () => {
    const { logicFunctionExecutorService, driverWarmUp } =
      await createWarmUpExecutorService();

    await logicFunctionExecutorService.warmUp({
      workspaceId: 'workspace-id',
      logicFunctionId: 'logic-function-id',
    });

    const { env } = driverWarmUp.mock.calls[0][0];

    expect(env).toMatchObject({ PROVIDER_CLIENT_ID: 'client-id' });
    expect(env).not.toHaveProperty('PROVIDER_CLIENT_SECRET');
  });

  it('does not prepare or warm up a function of a stopped application', async () => {
    const { logicFunctionExecutorService, driverPrepare, driverWarmUp } =
      await createWarmUpExecutorService({ isApplicationStopped: true });

    await logicFunctionExecutorService.warmUp({
      workspaceId: 'workspace-id',
      logicFunctionId: 'logic-function-id',
    });

    expect(driverPrepare).not.toHaveBeenCalled();
    expect(driverWarmUp).not.toHaveBeenCalled();
  });

  it('does not warm up a function whose application was stopped while it was prepared', async () => {
    const { logicFunctionExecutorService, driverPrepare, driverWarmUp } =
      await createWarmUpExecutorService({
        isApplicationStoppedAfterPreparation: true,
      });

    await logicFunctionExecutorService.warmUp({
      workspaceId: 'workspace-id',
      logicFunctionId: 'logic-function-id',
    });

    expect(driverPrepare).toHaveBeenCalled();
    expect(driverWarmUp).not.toHaveBeenCalled();
  });

  it('rethrows a failed preparation so the warm-up job retries it', async () => {
    const { logicFunctionExecutorService, driverWarmUp } =
      await createWarmUpExecutorService({
        driverPrepare: jest.fn().mockRejectedValue(new Error('Lambda down')),
      });

    await expect(
      logicFunctionExecutorService.warmUp({
        workspaceId: 'workspace-id',
        logicFunctionId: 'logic-function-id',
      }),
    ).rejects.toThrow('Lambda down');
    expect(driverWarmUp).not.toHaveBeenCalled();
  });
});
