import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { type IdentifiedAccount } from 'twenty-shared/application';
import { ConnectedAccountProvider } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { IsNull, Not, Repository } from 'typeorm';

import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { AppConnectionAccessService } from 'src/engine/core-modules/application/connection-provider/app-connection-access.service';
import { ConnectionProviderExceptionCode } from 'src/engine/core-modules/application/connection-provider/connection-provider-exception-code.enum';
import { type ConnectionProviderEntity } from 'src/engine/core-modules/application/connection-provider/connection-provider.entity';
import { ConnectionProviderException } from 'src/engine/core-modules/application/connection-provider/connection-provider.exception';
import { type TokenExchangeResponse } from 'src/engine/core-modules/application/connection-provider/types/token-exchange-response.type';
import { extractEmailFromIdTokenClaims } from 'src/engine/core-modules/application/connection-provider/utils/extract-email-from-id-token-claims.util';
import {
  AuthException,
  AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';
import { BillingSubscriptionUpdateService } from 'src/engine/core-modules/billing/services/billing-subscription-update.service';
import { type PlaintextString } from 'src/engine/core-modules/secret-encryption/branded-strings/plaintext-string.type';
import { assertUserWorkspaceIsNotSuspendedOrThrow } from 'src/engine/core-modules/user-workspace/utils/assert-user-workspace-is-not-suspended-or-throw.util';
import { UserEntity } from 'src/engine/core-modules/user/user.entity';
import {
  ConnectedAccountEntity,
  type ConnectedAccountScope,
} from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { CONNECTED_ACCOUNT_BILLED_EVENT } from 'src/engine/metadata-modules/connected-account/constants/connected-account-billed.constant';
import { CONNECTED_ACCOUNT_CONNECTION_CHANGED_EVENT } from 'src/engine/metadata-modules/connected-account/constants/connected-account-connection-changed.constant';
import { ConnectedAccountTokenEncryptionService } from 'src/engine/metadata-modules/connected-account/services/connected-account-token-encryption.service';
import { type ConnectedAccountBilledEvent } from 'src/engine/metadata-modules/connected-account/types/connected-account-billed.type';
import { type ConnectedAccountConnectionChangedEvent } from 'src/engine/metadata-modules/connected-account/types/connected-account-connection-changed.type';
import { buildConnectedAccountUsableByCallerWhere } from 'src/engine/metadata-modules/connected-account/utils/build-connected-account-usable-by-caller-where.util';
import { WorkspaceEventEmitter } from 'src/engine/workspace-event-emitter/workspace-event-emitter';

type ConnectedAccountCredentials = {
  accessToken: PlaintextString | null;
  refreshToken: PlaintextString | null;
  scopes: string[] | null;
  accessTokenExpiresAt?: Date | null;
};

@Injectable()
export class ConnectionProviderConnectedAccountService {
  constructor(
    private readonly connectedAccountTokenEncryptionService: ConnectedAccountTokenEncryptionService,
    private readonly appConnectionAccessService: AppConnectionAccessService,
    @InjectRepository(ConnectedAccountEntity)
    private readonly connectedAccountRepository: Repository<ConnectedAccountEntity>,
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    private readonly workspaceEventEmitter: WorkspaceEventEmitter,
    private readonly billingSubscriptionUpdateService: BillingSubscriptionUpdateService,
    private readonly coreEntityCacheService: CoreEntityCacheService,
  ) {}

  async assertCallerCanConnectOrThrow({
    connectionProviderId,
    workspaceId,
    userWorkspaceId,
    scope,
    reconnectingConnectedAccountId,
  }: {
    connectionProviderId: string;
    workspaceId: string;
    userWorkspaceId: string;
    scope: ConnectedAccountScope;
    reconnectingConnectedAccountId: string | null;
  }): Promise<ConnectedAccountEntity | null> {
    const userWorkspace = await this.coreEntityCacheService.get(
      'userWorkspaceEntity',
      userWorkspaceId,
    );

    if (!isDefined(userWorkspace)) {
      throw new AuthException(
        'User workspace not found',
        AuthExceptionCode.USER_WORKSPACE_NOT_FOUND,
      );
    }

    assertUserWorkspaceIsNotSuspendedOrThrow({ userWorkspace });

    const reconnectTarget = await this.findReconnectTargetUsableByCallerOrThrow(
      {
        connectionProviderId,
        workspaceId,
        userWorkspaceId,
        reconnectingConnectedAccountId,
      },
    );

    await this.appConnectionAccessService.validateCallerCanManageConnection({
      isWorkspaceShared: scope === 'WORKSPACE',
      workspaceId,
      userWorkspaceId,
    });

    return reconnectTarget;
  }

  async resolveHandle({
    idToken,
    userId,
  }: {
    idToken: TokenExchangeResponse['idToken'];
    userId: string;
  }): Promise<string> {
    const idTokenEmail = isDefined(idToken)
      ? extractEmailFromIdTokenClaims(idToken)
      : null;

    if (isDefined(idTokenEmail)) {
      return idTokenEmail;
    }

    const user = await this.userRepository.findOneBy({ id: userId });

    if (!isDefined(user)) {
      throw new ConnectionProviderException(
        'User not found',
        ConnectionProviderExceptionCode.INVALID_STATE,
      );
    }

    return user.email;
  }

  async persist({
    provider,
    credentials,
    handle,
    identifiedAccount,
    workspaceId,
    userId,
    userWorkspaceId,
    scope,
    reconnectingConnectedAccountId,
  }: {
    provider: Pick<
      ConnectionProviderEntity,
      'id' | 'displayName' | 'applicationId'
    >;
    credentials: ConnectedAccountCredentials | undefined;
    handle: string | undefined;
    identifiedAccount: IdentifiedAccount | null;
    workspaceId: string;
    userId: string;
    userWorkspaceId: string;
    scope: ConnectedAccountScope;
    reconnectingConnectedAccountId: string | null;
  }): Promise<ConnectedAccountEntity> {
    const sharedFields = {
      ...(isDefined(credentials) && {
        accessToken:
          this.connectedAccountTokenEncryptionService.encryptNullable({
            plaintext: credentials.accessToken,
            workspaceId,
          }),
        refreshToken:
          this.connectedAccountTokenEncryptionService.encryptNullable({
            plaintext: credentials.refreshToken,
            workspaceId,
          }),
        scopes: credentials.scopes,
        lastCredentialsRefreshedAt: new Date(),
        accessTokenExpiresAt: credentials.accessTokenExpiresAt ?? null,
      }),
      ...(isDefined(handle) && { handle }),
      authFailedAt: null,
      authFailedReason: null,
      archivedAt: null,
      scope,
      externalAccountId: identifiedAccount?.externalAccountId ?? null,
    };

    if (isDefined(reconnectingConnectedAccountId)) {
      const reconnectTarget = {
        id: reconnectingConnectedAccountId,
        workspaceId,
      };

      const reconnect = async () => {
        // Compared and written in one statement so overlapping reconnects cannot pin different accounts.
        const updateResult = await this.connectedAccountRepository.update(
          isDefined(identifiedAccount)
            ? [
                { ...reconnectTarget, externalAccountId: IsNull() },
                {
                  ...reconnectTarget,
                  externalAccountId: identifiedAccount.externalAccountId,
                },
              ]
            : reconnectTarget,
          { ...sharedFields, userWorkspaceId },
        );

        const reconnectedAccount =
          await this.connectedAccountRepository.findOneByOrFail(
            reconnectTarget,
          );

        if (updateResult.affected === 0 && isDefined(identifiedAccount)) {
          const authorizedAccountHandle =
            identifiedAccount.handle ?? identifiedAccount.externalAccountId;

          throw new ConnectionProviderException(
            `You authorized ${authorizedAccountHandle}, but this connection belongs to ${reconnectedAccount.handle}. Reconnect with ${reconnectedAccount.handle}, or add a new connection for ${authorizedAccountHandle}.`,
            ConnectionProviderExceptionCode.RECONNECT_ACCOUNT_MISMATCH,
          );
        }

        return reconnectedAccount;
      };

      const reconnectingAccount =
        await this.connectedAccountRepository.findOneBy(reconnectTarget);

      const isArchived = isDefined(reconnectingAccount?.archivedAt);
      const isOwnerChanging =
        isDefined(reconnectingAccount) &&
        reconnectingAccount.userWorkspaceId !== userWorkspaceId;

      const connectedAccount =
        isArchived || isOwnerChanging
          ? await this.chargeThenPersist({
              workspaceId,
              provider,
              userWorkspaceId,
              reconnectingConnectedAccountId,
              shouldNotifyBilled: isArchived,
              persist: reconnect,
            })
          : await reconnect();

      this.emitConnectionChanged(connectedAccount);

      return connectedAccount;
    }

    const name =
      identifiedAccount?.name ??
      (await this.buildDefaultConnectedAccountName({ provider, workspaceId }));

    const created = this.connectedAccountRepository.create({
      ...sharedFields,
      handle: handle ?? (await this.resolveHandle({ idToken: null, userId })),
      name,
      scope,
      provider: ConnectedAccountProvider.APP,
      workspaceId,
      applicationId: provider.applicationId,
      connectionProviderId: provider.id,
      userWorkspaceId,
    });

    const connectedAccount = await this.chargeThenPersist({
      workspaceId,
      provider,
      userWorkspaceId,
      shouldNotifyBilled: true,
      persist: () => this.connectedAccountRepository.save(created),
    });

    this.emitConnectionChanged(connectedAccount);

    return connectedAccount;
  }

  private async buildDefaultConnectedAccountName({
    provider,
    workspaceId,
  }: {
    provider: Pick<ConnectionProviderEntity, 'id' | 'displayName'>;
    workspaceId: string;
  }): Promise<string> {
    const existingCount = await this.connectedAccountRepository.count({
      where: { connectionProviderId: provider.id, workspaceId },
    });

    return `${provider.displayName} #${existingCount + 1}`;
  }

  private async chargeThenPersist({
    workspaceId,
    provider,
    userWorkspaceId,
    reconnectingConnectedAccountId,
    shouldNotifyBilled,
    persist,
  }: {
    workspaceId: string;
    provider: Pick<ConnectionProviderEntity, 'displayName' | 'applicationId'>;
    userWorkspaceId: string;
    reconnectingConnectedAccountId?: string;
    shouldNotifyBilled: boolean;
    persist: () => Promise<ConnectedAccountEntity>;
  }): Promise<ConnectedAccountEntity> {
    const chargeOutcome =
      await this.billingSubscriptionUpdateService.chargeApplicationsThenPersist(
        {
          workspaceId,
          additionalConnectedAccount: {
            applicationId: provider.applicationId,
            userWorkspaceId,
            reconnectingConnectedAccountId,
          },
          persist,
        },
      );

    if (chargeOutcome.isPaymentDeclined) {
      throw new ConnectionProviderException(
        "We couldn't bill this connection. Update your payment method and try again.",
        ConnectionProviderExceptionCode.APPLICATION_CHARGE_DECLINED,
      );
    }

    if (
      shouldNotifyBilled &&
      isNonEmptyArray(chargeOutcome.chargedPriceUniversalIdentifiers)
    ) {
      this.emitBilled({
        connectedAccount: chargeOutcome.persisted,
        connectionProviderDisplayName: provider.displayName,
        billedPriceUniversalIdentifiers:
          chargeOutcome.chargedPriceUniversalIdentifiers,
      });
    }

    return chargeOutcome.persisted;
  }

  private emitBilled({
    connectedAccount: {
      id,
      workspaceId,
      applicationId,
      handle,
      userWorkspaceId,
    },
    connectionProviderDisplayName,
    billedPriceUniversalIdentifiers,
  }: {
    connectedAccount: Pick<
      ConnectedAccountEntity,
      'id' | 'workspaceId' | 'applicationId' | 'handle' | 'userWorkspaceId'
    >;
    connectionProviderDisplayName: string;
    billedPriceUniversalIdentifiers: string[];
  }): void {
    if (!isDefined(applicationId)) {
      return;
    }

    this.workspaceEventEmitter.emitCustomBatchEvent<ConnectedAccountBilledEvent>(
      CONNECTED_ACCOUNT_BILLED_EVENT,
      [
        {
          connectedAccountId: id,
          applicationId,
          handle,
          userWorkspaceId,
          connectionProviderDisplayName,
          billedAt: new Date().toISOString(),
          billedPriceUniversalIdentifiers,
        },
      ],
      workspaceId,
    );
  }

  private emitConnectionChanged({
    id,
    workspaceId,
    applicationId,
  }: Pick<
    ConnectedAccountEntity,
    'id' | 'workspaceId' | 'applicationId'
  >): void {
    if (!isDefined(applicationId)) {
      return;
    }

    this.workspaceEventEmitter.emitCustomBatchEvent<ConnectedAccountConnectionChangedEvent>(
      CONNECTED_ACCOUNT_CONNECTION_CHANGED_EVENT,
      [{ connectedAccountId: id, applicationId }],
      workspaceId,
    );
  }

  async findConnectedAccountForReport({
    provider,
    workspaceId,
    userWorkspaceId,
    externalAccountId,
    reconnectingConnectedAccountId,
  }: {
    provider: Pick<ConnectionProviderEntity, 'id'>;
    workspaceId: string;
    userWorkspaceId: string;
    externalAccountId: string;
    reconnectingConnectedAccountId: string | null;
  }): Promise<Pick<
    ConnectedAccountEntity,
    'id' | 'archivedAt' | 'authFailedAt'
  > | null> {
    return this.connectedAccountRepository.findOne({
      where: isDefined(reconnectingConnectedAccountId)
        ? {
            id: reconnectingConnectedAccountId,
            workspaceId,
            connectionProviderId: provider.id,
          }
        : {
            workspaceId,
            connectionProviderId: provider.id,
            userWorkspaceId,
            externalAccountId,
          },
      select: { id: true, archivedAt: true, authFailedAt: true },
    });
  }

  // A member can forge the callback that names the external account
  async assertAccountNotConnectedByAnotherMemberOrThrow({
    provider,
    workspaceId,
    userWorkspaceId,
    externalAccountId,
    connectedAccountId,
  }: {
    provider: Pick<ConnectionProviderEntity, 'id'>;
    workspaceId: string;
    userWorkspaceId: string;
    externalAccountId: string;
    connectedAccountId: string | null;
  }): Promise<void> {
    const isConnectedByAnotherMember =
      await this.connectedAccountRepository.exists({
        where: {
          workspaceId,
          connectionProviderId: provider.id,
          externalAccountId,
          userWorkspaceId: Not(userWorkspaceId),
          ...(isDefined(connectedAccountId) && {
            id: Not(connectedAccountId),
          }),
        },
      });

    if (isConnectedByAnotherMember) {
      throw new ConnectionProviderException(
        'This account is already connected by another member of this workspace.',
        ConnectionProviderExceptionCode.ACCOUNT_CONNECTED_BY_ANOTHER_MEMBER,
      );
    }
  }

  private async findReconnectTargetUsableByCallerOrThrow({
    connectionProviderId,
    workspaceId,
    userWorkspaceId,
    reconnectingConnectedAccountId,
  }: {
    connectionProviderId: string;
    workspaceId: string;
    userWorkspaceId: string;
    reconnectingConnectedAccountId: string | null;
  }): Promise<ConnectedAccountEntity | null> {
    if (!isDefined(reconnectingConnectedAccountId)) {
      return null;
    }

    const reconnectTarget = await this.connectedAccountRepository.findOne({
      where: buildConnectedAccountUsableByCallerWhere({
        baseWhere: {
          id: reconnectingConnectedAccountId,
          workspaceId,
          connectionProviderId,
        },
        userWorkspaceId,
      }),
    });

    if (!isDefined(reconnectTarget)) {
      throw new ConnectionProviderException(
        `Cannot reconnect connectedAccount ${reconnectingConnectedAccountId}: not found in this workspace for the requested provider, or not usable by this member.`,
        ConnectionProviderExceptionCode.FORBIDDEN,
      );
    }

    return reconnectTarget;
  }
}
