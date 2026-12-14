import { Test, type TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { Not } from 'typeorm';

import { AppConnectionAccessService } from 'src/engine/core-modules/application/connection-provider/app-connection-access.service';
import { ConnectionProviderConnectedAccountService } from 'src/engine/core-modules/application/connection-provider/connection-provider-connected-account.service';
import { ConnectionProviderExceptionCode } from 'src/engine/core-modules/application/connection-provider/connection-provider-exception-code.enum';
import { BillingSubscriptionUpdateService } from 'src/engine/core-modules/billing/services/billing-subscription-update.service';
import { UserEntity } from 'src/engine/core-modules/user/user.entity';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { ConnectedAccountTokenEncryptionService } from 'src/engine/metadata-modules/connected-account/services/connected-account-token-encryption.service';
import { WorkspaceEventEmitter } from 'src/engine/workspace-event-emitter/workspace-event-emitter';

describe('ConnectionProviderConnectedAccountService', () => {
  let service: ConnectionProviderConnectedAccountService;
  const exists = jest.fn();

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
        { provide: AppConnectionAccessService, useValue: {} },
        {
          provide: getRepositoryToken(ConnectedAccountEntity),
          useValue: { exists },
        },
        { provide: getRepositoryToken(UserEntity), useValue: {} },
        { provide: WorkspaceEventEmitter, useValue: {} },
        { provide: BillingSubscriptionUpdateService, useValue: {} },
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
});
