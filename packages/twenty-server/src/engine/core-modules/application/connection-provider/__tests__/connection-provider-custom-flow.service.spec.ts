import { Test, type TestingModule } from '@nestjs/testing';

import { ConnectionProviderAuthorizationStateService } from 'src/engine/core-modules/application/connection-provider/connection-provider-authorization-state.service';
import { ConnectionProviderConnectedAccountService } from 'src/engine/core-modules/application/connection-provider/connection-provider-connected-account.service';
import { ConnectionProviderCustomFlowService } from 'src/engine/core-modules/application/connection-provider/connection-provider-custom-flow.service';
import { ConnectionProviderLifecycleHookService } from 'src/engine/core-modules/application/connection-provider/connection-provider-lifecycle-hook.service';
import { type ConnectionProviderEntity } from 'src/engine/core-modules/application/connection-provider/connection-provider.entity';
import { ConnectionProviderService } from 'src/engine/core-modules/application/connection-provider/connection-provider.service';
import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

describe('ConnectionProviderCustomFlowService', () => {
  let service: ConnectionProviderCustomFlowService;
  const assertCallerCanConnectOrThrow = jest.fn();
  const runAuthorize = jest.fn();

  const connectionProvider = {
    id: 'connection-provider-id',
    name: 'linkedin',
    type: 'custom',
    applicationId: 'application-id',
    customConfig: {
      authorizeLogicFunctionUniversalIdentifier: 'authorize-id',
      callbackLogicFunctionUniversalIdentifier: 'callback-id',
    },
  } as unknown as ConnectionProviderEntity;

  const startAuthorizationFlow = (
    reconnectingConnectedAccountId: string | null,
  ) =>
    service.startAuthorizationFlow({
      connectionProvider,
      workspaceId: 'workspace-id',
      userId: 'user-id',
      userWorkspaceId: 'user-workspace-id',
      reconnectingConnectedAccountId,
      redirectLocation: null,
    });

  beforeEach(async () => {
    jest.clearAllMocks();
    runAuthorize.mockResolvedValue('https://provider.example/authorize');

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ConnectionProviderCustomFlowService,
        { provide: ConnectionProviderService, useValue: {} },
        {
          provide: ConnectionProviderAuthorizationStateService,
          useValue: { sign: jest.fn().mockResolvedValue('state') },
        },
        {
          provide: ConnectionProviderConnectedAccountService,
          useValue: { assertCallerCanConnectOrThrow },
        },
        {
          provide: ConnectionProviderLifecycleHookService,
          useValue: { runAuthorize },
        },
        { provide: CacheLockService, useValue: {} },
        {
          provide: TwentyConfigService,
          useValue: { get: () => 'https://twenty.example' },
        },
      ],
    }).compile();

    service = module.get(ConnectionProviderCustomFlowService);
  });

  it('tells the authorize function which connection is being reconnected', async () => {
    assertCallerCanConnectOrThrow.mockResolvedValue({
      id: 'connected-account-id',
      externalAccountId: 'acc_1',
    });

    await startAuthorizationFlow('connected-account-id');

    expect(runAuthorize).toHaveBeenCalledWith(
      expect.objectContaining({
        reconnectingConnection: {
          id: 'connected-account-id',
          externalAccountId: 'acc_1',
        },
      }),
    );
  });

  it('names no connection when adding one', async () => {
    assertCallerCanConnectOrThrow.mockResolvedValue(null);

    await expect(startAuthorizationFlow(null)).resolves.toEqual({
      authorizationUrl: 'https://provider.example/authorize',
    });
    expect(runAuthorize).toHaveBeenCalledWith(
      expect.objectContaining({ reconnectingConnection: undefined }),
    );
  });
});
