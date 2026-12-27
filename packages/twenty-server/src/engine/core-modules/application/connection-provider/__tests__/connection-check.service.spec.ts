import { Test, type TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { ApplicationHealthStatus } from 'twenty-shared/application';

import { AppConnectionAccessService } from 'src/engine/core-modules/application/connection-provider/app-connection-access.service';
import { ConnectionCheckService } from 'src/engine/core-modules/application/connection-provider/connection-check.service';
import { ConnectionProviderLifecycleHookService } from 'src/engine/core-modules/application/connection-provider/connection-provider-lifecycle-hook.service';
import { ConnectionProviderService } from 'src/engine/core-modules/application/connection-provider/connection-provider.service';
import { CONNECTION_CHECK_MAX_CONCURRENCY } from 'src/engine/core-modules/application/connection-provider/constants/connection-check-max-concurrency.constant';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { ThrottlerService } from 'src/engine/core-modules/throttler/throttler.service';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';

const WORKSPACE_ID = 'workspace-id';
const APPLICATION_ID = 'application-id';
const USER_WORKSPACE_ID = 'user-workspace-id';
const AUTH_CONTEXT = {
  type: 'user',
  workspace: { id: WORKSPACE_ID },
  userWorkspaceId: USER_WORKSPACE_ID,
} as unknown as WorkspaceAuthContext;

const PROVIDER = {
  id: 'connection-provider-id',
  name: 'github-user',
  applicationId: APPLICATION_ID,
  checkConnectionLogicFunctionUniversalIdentifier: 'check-function-id',
  oauthConfig: {
    authorizationEndpoint: 'https://github.com/login/oauth/authorize',
    tokenEndpoint: 'https://github.com/login/oauth/access_token',
    revokeEndpoint: null,
  },
  oauthDiscoveryConfig: null,
};

const OWN_CONNECTION = {
  id: 'own-connection-id',
  connectionProviderId: PROVIDER.id,
  scope: 'USER',
};

const SHARED_CONNECTION = {
  id: 'shared-connection-id',
  connectionProviderId: PROVIDER.id,
  scope: 'WORKSPACE',
};

describe('ConnectionCheckService', () => {
  let service: ConnectionCheckService;
  const find = jest.fn();
  const findOneByIdOrThrow = jest.fn();
  const canCallerManageConnection = jest.fn();
  const runCheckConnection = jest.fn();
  const tokenBucketThrottleOrThrow = jest.fn();

  const runForConnectionProvider = () =>
    service.runForConnectionProvider({
      connectionProviderId: PROVIDER.id,
      workspaceId: WORKSPACE_ID,
      userWorkspaceId: USER_WORKSPACE_ID,
      authContext: AUTH_CONTEXT,
    });

  beforeEach(async () => {
    jest.resetAllMocks();
    findOneByIdOrThrow.mockResolvedValue(PROVIDER);
    find.mockResolvedValue([OWN_CONNECTION]);
    canCallerManageConnection.mockResolvedValue(true);
    runCheckConnection.mockResolvedValue({ status: 'OK' });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ConnectionCheckService,
        {
          provide: getRepositoryToken(ConnectedAccountEntity),
          useValue: { find },
        },
        {
          provide: ConnectionProviderService,
          useValue: { findOneByIdOrThrow },
        },
        {
          provide: AppConnectionAccessService,
          useValue: { canCallerManageConnection },
        },
        {
          provide: ConnectionProviderLifecycleHookService,
          useValue: { runCheckConnection },
        },
        { provide: ThrottlerService, useValue: { tokenBucketThrottleOrThrow } },
      ],
    }).compile();

    service = module.get(ConnectionCheckService);
  });

  it("runs each connection's check as the requesting member in one call", async () => {
    find.mockResolvedValue([OWN_CONNECTION, SHARED_CONNECTION]);
    runCheckConnection.mockImplementation(({ connectedAccountId }) =>
      connectedAccountId === OWN_CONNECTION.id
        ? {
            status: 'WARNING',
            title: 'GitHub is not installed on any of your accounts',
            action: {
              label: 'Install on GitHub',
              location: 'https://github.com/apps/twenty/installations/new',
            },
          }
        : { status: 'OK' },
    );

    await expect(runForConnectionProvider()).resolves.toEqual([
      {
        connectedAccountId: OWN_CONNECTION.id,
        result: {
          status: ApplicationHealthStatus.WARNING,
          title: 'GitHub is not installed on any of your accounts',
          description: null,
          action: {
            label: 'Install on GitHub',
            location: 'https://github.com/apps/twenty/installations/new',
          },
        },
      },
      {
        connectedAccountId: SHARED_CONNECTION.id,
        result: {
          status: ApplicationHealthStatus.OK,
          title: null,
          description: null,
          action: null,
        },
      },
    ]);
    expect(runCheckConnection).toHaveBeenCalledWith(
      expect.objectContaining({
        connectedAccountId: OWN_CONNECTION.id,
        authContext: AUTH_CONTEXT,
      }),
    );
    expect(tokenBucketThrottleOrThrow).toHaveBeenCalledTimes(1);
  });

  it('leaves out shared connections the member cannot manage', async () => {
    find.mockResolvedValue([OWN_CONNECTION, SHARED_CONNECTION]);
    canCallerManageConnection.mockImplementation(
      async ({ isWorkspaceShared }) => !isWorkspaceShared,
    );

    const results = await runForConnectionProvider();

    expect(results.map(({ connectedAccountId }) => connectedAccountId)).toEqual(
      [OWN_CONNECTION.id],
    );
    expect(runCheckConnection).toHaveBeenCalledTimes(1);
  });

  it('returns nothing and spends no rate limit when the provider declares no check', async () => {
    findOneByIdOrThrow.mockResolvedValue({
      ...PROVIDER,
      checkConnectionLogicFunctionUniversalIdentifier: null,
    });

    await expect(runForConnectionProvider()).resolves.toEqual([]);
    expect(find).not.toHaveBeenCalled();
    expect(tokenBucketThrottleOrThrow).not.toHaveBeenCalled();
  });

  it('returns nothing and spends no rate limit when the member has no checkable connection', async () => {
    find.mockResolvedValue([]);

    await expect(runForConnectionProvider()).resolves.toEqual([]);
    expect(tokenBucketThrottleOrThrow).not.toHaveBeenCalled();
    expect(runCheckConnection).not.toHaveBeenCalled();
  });

  it('runs the checks a few at a time', async () => {
    const connections = Array.from({ length: 10 }, (_, index) => ({
      ...OWN_CONNECTION,
      id: `connection-${index}`,
    }));
    let runningCheckCount = 0;
    let maxRunningCheckCount = 0;

    find.mockResolvedValue(connections);
    runCheckConnection.mockImplementation(async () => {
      runningCheckCount++;
      maxRunningCheckCount = Math.max(maxRunningCheckCount, runningCheckCount);
      await Promise.resolve();
      runningCheckCount--;

      return { status: 'OK' };
    });

    const results = await runForConnectionProvider();

    expect(results).toHaveLength(connections.length);
    expect(maxRunningCheckCount).toBe(CONNECTION_CHECK_MAX_CONCURRENCY);
  });

  it('leaves out a connection whose check throws', async () => {
    find.mockResolvedValue([OWN_CONNECTION, SHARED_CONNECTION]);
    runCheckConnection.mockImplementation(async ({ connectedAccountId }) => {
      if (connectedAccountId === OWN_CONNECTION.id) {
        throw new Error('boom');
      }

      return { status: 'OK' };
    });

    const results = await runForConnectionProvider();

    expect(results.map(({ connectedAccountId }) => connectedAccountId)).toEqual(
      [SHARED_CONNECTION.id],
    );
  });

  it('reads a failed or malformed check as unknown', async () => {
    runCheckConnection.mockResolvedValue(undefined);

    await expect(runForConnectionProvider()).resolves.toEqual([
      {
        connectedAccountId: OWN_CONNECTION.id,
        result: {
          status: ApplicationHealthStatus.UNKNOWN,
          title: null,
          description: null,
          action: null,
        },
      },
    ]);
  });

  it('drops an action that leaves for a host the provider does not own', async () => {
    runCheckConnection.mockResolvedValue({
      status: 'ERROR',
      title: 'Access revoked',
      action: { label: 'Fix', location: 'https://evil.example/fix' },
    });

    const [connectionCheck] = await runForConnectionProvider();

    expect(connectionCheck.result.action).toBeNull();
  });
});
