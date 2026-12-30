import { Test, type TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { Not } from 'typeorm';

import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { AppConnectionAccessService } from 'src/engine/core-modules/application/connection-provider/app-connection-access.service';
import { ConnectionProviderConnectedAccountService } from 'src/engine/core-modules/application/connection-provider/connection-provider-connected-account.service';
import { ConnectionProviderExceptionCode } from 'src/engine/core-modules/application/connection-provider/connection-provider-exception-code.enum';
import { AuthExceptionCode } from 'src/engine/core-modules/auth/auth.exception';
import { BillingSubscriptionUpdateService } from 'src/engine/core-modules/billing/services/billing-subscription-update.service';
import { UserEntity } from 'src/engine/core-modules/user/user.entity';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { ConnectedAccountTokenEncryptionService } from 'src/engine/metadata-modules/connected-account/services/connected-account-token-encryption.service';
import { WorkspaceEventEmitter } from 'src/engine/workspace-event-emitter/workspace-event-emitter';

describe('ConnectionProviderConnectedAccountService', () => {
  let service: ConnectionProviderConnectedAccountService;
  const exists = jest.fn();
  const findOne = jest.fn();
  const getCachedEntity = jest.fn();
  const validateCallerCanManageConnection = jest.fn();

  const assertAccountNotConnectedByAnotherMember = (
    connectedAccountId: string | null,
  ) =>
    service.assertAccountNotConnectedByAnotherMemberOrThrow({
      provider: { id: 'connection-provider-id' },
      workspaceId: 'workspace-id',
      userWorkspaceId: 'user-workspace-id',
      externalAccountId: 'acc_1',
      connectedAccountId,
    });

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ConnectionProviderConnectedAccountService,
        { provide: ConnectedAccountTokenEncryptionService, useValue: {} },
        {
          provide: AppConnectionAccessService,
          useValue: { validateCallerCanManageConnection },
        },
        {
          provide: getRepositoryToken(ConnectedAccountEntity),
          useValue: { exists, findOne },
        },
        { provide: getRepositoryToken(UserEntity), useValue: {} },
        { provide: WorkspaceEventEmitter, useValue: {} },
        { provide: BillingSubscriptionUpdateService, useValue: {} },
        {
          provide: CoreEntityCacheService,
          useValue: { get: getCachedEntity },
        },
      ],
    }).compile();

    service = module.get(ConnectionProviderConnectedAccountService);
  });

  it('refuses an account another member has already connected', async () => {
    exists.mockResolvedValue(true);

    await expect(
      assertAccountNotConnectedByAnotherMember(null),
    ).rejects.toMatchObject({
      code: ConnectionProviderExceptionCode.ACCOUNT_CONNECTED_BY_ANOTHER_MEMBER,
    });
    expect(exists).toHaveBeenCalledWith({
      where: {
        workspaceId: 'workspace-id',
        connectionProviderId: 'connection-provider-id',
        externalAccountId: 'acc_1',
        userWorkspaceId: Not('user-workspace-id'),
      },
    });
  });

  it('accepts an account no other member has connected', async () => {
    exists.mockResolvedValue(false);

    await expect(
      assertAccountNotConnectedByAnotherMember(null),
    ).resolves.toBeUndefined();
  });

  it('leaves the connection being reconnected out of the lookup', async () => {
    exists.mockResolvedValue(false);

    await assertAccountNotConnectedByAnotherMember('connected-account-id');

    expect(exists).toHaveBeenCalledWith({
      where: expect.objectContaining({ id: Not('connected-account-id') }),
    });
  });

  describe('assertCallerCanConnectOrThrow', () => {
    beforeEach(() => {
      getCachedEntity.mockResolvedValue({ suspendedAt: null });
    });

    const assertCallerCanConnect = (
      reconnectingConnectedAccountId: string | null,
    ) =>
      service.assertCallerCanConnectOrThrow({
        connectionProviderId: 'connection-provider-id',
        workspaceId: 'workspace-id',
        userWorkspaceId: 'user-workspace-id',
        scope: 'USER',
        reconnectingConnectedAccountId,
      });

    it('returns the connection being reconnected', async () => {
      const reconnectTarget = {
        id: 'connected-account-id',
        externalAccountId: 'acc_1',
      };

      findOne.mockResolvedValue(reconnectTarget);

      await expect(
        assertCallerCanConnect('connected-account-id'),
      ).resolves.toBe(reconnectTarget);
      expect(validateCallerCanManageConnection).toHaveBeenCalled();
    });

    it('returns null when adding a connection', async () => {
      await expect(assertCallerCanConnect(null)).resolves.toBeNull();
      expect(findOne).not.toHaveBeenCalled();
    });

    it('refuses a suspended member', async () => {
      getCachedEntity.mockResolvedValueOnce({
        suspendedAt: '2026-01-01T00:00:00.000Z',
      });

      await expect(assertCallerCanConnect(null)).rejects.toMatchObject({
        code: AuthExceptionCode.FORBIDDEN_EXCEPTION,
      });
      expect(validateCallerCanManageConnection).not.toHaveBeenCalled();
    });

    it('refuses a connection the caller cannot reconnect', async () => {
      findOne.mockResolvedValue(null);

      await expect(
        assertCallerCanConnect('connected-account-id'),
      ).rejects.toMatchObject({
        code: ConnectionProviderExceptionCode.FORBIDDEN,
      });
      expect(validateCallerCanManageConnection).not.toHaveBeenCalled();
    });
  });
});
