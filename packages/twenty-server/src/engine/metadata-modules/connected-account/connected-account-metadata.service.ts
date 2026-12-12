import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { ChannelVisibilityRuleSyncSchedulerService } from 'src/engine/permissions/channel-visibility/services/channel-visibility-rule-sync-scheduler.service';
import { type ConnectedAccountToolCapability } from 'src/engine/metadata-modules/connected-account/types/connected-account-tool-capability.type';
import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { isNonEmptyString } from '@sniptt/guards';
import { In, IsNull, Repository } from 'typeorm';

import {
  ConnectedAccountProvider,
  EmailOperation,
  MessageChannelType,
  WebhookSubscriptionStatus,
} from 'twenty-shared/types';
import {
  assertUnreachable,
  canConnectedAccountPerformEmailOperation,
  getEmailProvidersForOperation,
  isDefined,
  isNonEmptyArray,
  isValidUuid,
} from 'twenty-shared/utils';

import { ConnectionProviderLifecycleHookService } from 'src/engine/core-modules/application/connection-provider/connection-provider-lifecycle-hook.service';
import { AppOAuthRevokeService } from 'src/engine/core-modules/application/connection-provider/refresh/services/app-oauth-revoke.service';
import { CALENDAR_CHANNEL_DELETED_EVENT } from 'src/engine/metadata-modules/calendar-channel/constants/calendar-channel-deleted.constant';
import { CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { type CalendarChannelDeletedEvent } from 'src/engine/metadata-modules/calendar-channel/types/calendar-channel-deleted.type';
import { CONNECTED_ACCOUNT_DELETED_EVENT } from 'src/engine/metadata-modules/connected-account/constants/connected-account-deleted.constant';
import {
  ConnectedAccountException,
  ConnectedAccountExceptionCode,
} from 'src/engine/metadata-modules/connected-account/connected-account.exception';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { type ConnectedAccountDeletedEvent } from 'src/engine/metadata-modules/connected-account/types/connected-account-deleted.type';
import { type ConnectedAccountForWorkflowStepResolution } from 'src/engine/metadata-modules/connected-account/types/connected-account-for-workflow-step-resolution.type';
import { type ConnectedAccountUsableByCaller } from 'src/engine/metadata-modules/connected-account/types/connected-account-usable-by-caller.type';
import { buildConnectedAccountUsableByCallerWhere } from 'src/engine/metadata-modules/connected-account/utils/build-connected-account-usable-by-caller-where.util';
import { getConnectedAccountAdministrationPermissionFlag } from 'src/engine/metadata-modules/connected-account/utils/get-connected-account-administration-permission-flag.util';
import { isConnectedAccountUsableByCaller } from 'src/engine/metadata-modules/connected-account/utils/is-connected-account-usable-by-caller.util';
import { CONNECTED_ACCOUNT_CONNECTION_CHANGED_EVENT } from 'src/engine/metadata-modules/connected-account/constants/connected-account-connection-changed.constant';
import { type ConnectedAccountConnectionChangedEvent } from 'src/engine/metadata-modules/connected-account/types/connected-account-connection-changed.type';
import { MESSAGE_CHANNEL_DELETED_EVENT } from 'src/engine/metadata-modules/message-channel/constants/message-channel-deleted.constant';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { type MessageChannelDeletedEvent } from 'src/engine/metadata-modules/message-channel/types/message-channel-deleted.type';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { WorkspaceEventEmitter } from 'src/engine/workspace-event-emitter/workspace-event-emitter';
import { isCalendarCreationSupportedProvider } from 'src/modules/calendar/calendar-event-creation-manager/utils/is-calendar-creation-supported-provider.util';
import { CalendarWebhookSubscriptionService } from 'src/modules/connected-account/webhook-subscription-manager/services/calendar-webhook-subscription.service';
import { MessagingWebhookSubscriptionService } from 'src/modules/connected-account/webhook-subscription-manager/services/messaging-webhook-subscription.service';

@Injectable()
export class ConnectedAccountMetadataService {
  private readonly logger = new Logger(ConnectedAccountMetadataService.name);

  constructor(
    @InjectRepository(ConnectedAccountEntity)
    private readonly repository: Repository<ConnectedAccountEntity>,
    @InjectRepository(CalendarChannelEntity)
    private readonly calendarChannelRepository: Repository<CalendarChannelEntity>,
    @InjectRepository(MessageChannelEntity)
    private readonly messageChannelRepository: Repository<MessageChannelEntity>,
    private readonly appOAuthRevokeService: AppOAuthRevokeService,
    private readonly connectionProviderLifecycleHookService: ConnectionProviderLifecycleHookService,
    private readonly settingPermissionsService: SettingPermissionsService,
    private readonly workspaceEventEmitter: WorkspaceEventEmitter,
    private readonly channelVisibilityRuleSyncSchedulerService: ChannelVisibilityRuleSyncSchedulerService,
    private readonly calendarWebhookSubscriptionService: CalendarWebhookSubscriptionService,
    private readonly messagingWebhookSubscriptionService: MessagingWebhookSubscriptionService,
  ) {}

  async findMailboxesUsableByCaller({
    workspaceId,
    userWorkspaceId,
    operation,
  }: {
    workspaceId: string;
    userWorkspaceId?: string;
    operation: EmailOperation;
  }): Promise<ConnectedAccountUsableByCaller[]> {
    const connectedAccounts = await this.repository.find({
      where: {
        workspaceId,
        archivedAt: IsNull(),
        provider: In(getEmailProvidersForOperation(operation)),
      },
      order: { createdAt: 'ASC', id: 'ASC' },
      select: {
        id: true,
        handle: true,
        handleAliases: true,
        provider: true,
        name: true,
        scope: true,
        userWorkspaceId: true,
        connectionParameters: true,
      },
    });

    return connectedAccounts
      .filter((connectedAccount) =>
        canConnectedAccountPerformEmailOperation({
          connectedAccount,
          operation,
        }),
      )
      .filter((connectedAccount) =>
        this.isUsableByOptionalCaller({ connectedAccount, userWorkspaceId }),
      );
  }

  async resolveToolConnectedAccountIdUsableByCaller({
    workspaceId,
    userWorkspaceId,
    connectedAccountId,
    capability,
  }: {
    workspaceId: string;
    userWorkspaceId?: string;
    connectedAccountId?: string;
    capability: ConnectedAccountToolCapability;
  }): Promise<string | undefined> {
    if (isNonEmptyString(connectedAccountId)) {
      if (!isValidUuid(connectedAccountId)) {
        return undefined;
      }

      const connectedAccount = await this.repository.findOne({
        where: { id: connectedAccountId, workspaceId },
        select: { id: true, scope: true, userWorkspaceId: true },
      });

      return isDefined(connectedAccount) &&
        this.isUsableByOptionalCaller({ connectedAccount, userWorkspaceId })
        ? connectedAccount.id
        : undefined;
    }

    if (capability === 'CREATE_CALENDAR_EVENT') {
      return this.pickOwnOrFirstConnectedAccountId({
        connectedAccounts: await this.findCalendarEventCreatorsUsableByCaller({
          workspaceId,
          userWorkspaceId,
        }),
        userWorkspaceId,
      });
    }

    return this.pickOwnOrFirstConnectedAccountId({
      connectedAccounts: await this.findMailboxesUsableByCaller({
        workspaceId,
        userWorkspaceId,
        operation: capability,
      }),
      userWorkspaceId,
    });
  }

  private pickOwnOrFirstConnectedAccountId({
    connectedAccounts,
    userWorkspaceId,
  }: {
    connectedAccounts: Pick<ConnectedAccountEntity, 'id' | 'userWorkspaceId'>[];
    userWorkspaceId?: string;
  }): string | undefined {
    const ownConnectedAccount = connectedAccounts.find(
      (connectedAccount) =>
        isDefined(userWorkspaceId) &&
        connectedAccount.userWorkspaceId === userWorkspaceId,
    );

    return (ownConnectedAccount ?? connectedAccounts[0])?.id;
  }

  private async findCalendarEventCreatorsUsableByCaller({
    workspaceId,
    userWorkspaceId,
  }: {
    workspaceId: string;
    userWorkspaceId?: string;
  }): Promise<Pick<ConnectedAccountEntity, 'id' | 'userWorkspaceId'>[]> {
    const calendarChannels = await this.calendarChannelRepository.find({
      where: {
        workspaceId,
        isSyncEnabled: true,
        connectedAccount: { archivedAt: IsNull() },
      },
      relations: { connectedAccount: true },
      order: { createdAt: 'ASC' },
    });

    return calendarChannels
      .map(({ connectedAccount }) => connectedAccount)
      .filter(
        (connectedAccount) =>
          isDefined(connectedAccount) &&
          isCalendarCreationSupportedProvider(connectedAccount.provider) &&
          this.isUsableByOptionalCaller({ connectedAccount, userWorkspaceId }),
      );
  }

  private isUsableByOptionalCaller({
    connectedAccount,
    userWorkspaceId,
  }: {
    connectedAccount: Pick<ConnectedAccountEntity, 'scope' | 'userWorkspaceId'>;
    userWorkspaceId?: string;
  }): boolean {
    return isDefined(userWorkspaceId)
      ? isConnectedAccountUsableByCaller({ connectedAccount, userWorkspaceId })
      : connectedAccount.scope === 'WORKSPACE';
  }

  async findUsableByCaller({
    userWorkspaceId,
    workspaceId,
  }: {
    userWorkspaceId: string;
    workspaceId: string;
  }): Promise<ConnectedAccountEntity[]> {
    const accounts = await this.repository.find({
      where: buildConnectedAccountUsableByCallerWhere({
        baseWhere: { workspaceId },
        userWorkspaceId,
      }),
      order: { createdAt: 'ASC', id: 'ASC' },
    });

    const ownedAccounts = accounts.filter(
      (account) => account.userWorkspaceId === userWorkspaceId,
    );

    const activeSharedAccountsOwnedByOthers = accounts.filter(
      (account) =>
        account.userWorkspaceId !== userWorkspaceId &&
        !isDefined(account.archivedAt),
    );

    return [...ownedAccounts, ...activeSharedAccountsOwnedByOthers];
  }

  async findApplicationConnectedAccountsUsableByCaller({
    applicationId,
    workspaceId,
    userWorkspaceId,
  }: {
    applicationId: string;
    workspaceId: string;
    userWorkspaceId: string;
  }): Promise<ConnectedAccountEntity[]> {
    return this.repository.find({
      where: buildConnectedAccountUsableByCallerWhere({
        baseWhere: {
          applicationId,
          workspaceId,
          provider: ConnectedAccountProvider.APP,
          archivedAt: IsNull(),
        },
        userWorkspaceId,
      }),
      order: { createdAt: 'ASC', id: 'ASC' },
      select: {
        id: true,
        handle: true,
        provider: true,
        lastCredentialsRefreshedAt: true,
        authFailedAt: true,
        authFailedReason: true,
        archivedAt: true,
        handleAliases: true,
        scopes: true,
        lastSignedInAt: true,
        userWorkspaceId: true,
        connectionProviderId: true,
        applicationId: true,
        workspaceId: true,
        name: true,
        scope: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async findById({
    id,
    workspaceId,
  }: {
    id: string;
    workspaceId: string;
  }): Promise<ConnectedAccountEntity | null> {
    return this.repository.findOne({ where: { id, workspaceId } });
  }

  async findByIds({
    ids,
    workspaceId,
  }: {
    ids: string[];
    workspaceId: string;
  }): Promise<ConnectedAccountEntity[]> {
    if (ids.length === 0) {
      return [];
    }

    return this.repository.find({ where: { id: In(ids), workspaceId } });
  }

  async findByIdAndUserWorkspaceId({
    id,
    userWorkspaceId,
    workspaceId,
  }: {
    id: string;
    userWorkspaceId: string;
    workspaceId: string;
  }): Promise<ConnectedAccountEntity | null> {
    return this.repository.findOne({
      where: { id, userWorkspaceId, workspaceId },
    });
  }

  async verifyUsableByCaller({
    id,
    userWorkspaceId,
    workspaceId,
  }: {
    id: string;
    userWorkspaceId: string;
    workspaceId: string;
  }): Promise<ConnectedAccountEntity> {
    const connectedAccount = await this.findByIdOrThrow({ id, workspaceId });

    if (
      !isConnectedAccountUsableByCaller({ connectedAccount, userWorkspaceId })
    ) {
      throw new ConnectedAccountException(
        `Connected account ${id} is not usable by user workspace ${userWorkspaceId}`,
        ConnectedAccountExceptionCode.CONNECTED_ACCOUNT_OWNERSHIP_VIOLATION,
      );
    }

    return connectedAccount;
  }

  async isAdministrableByCaller({
    connectedAccount,
    userWorkspaceId,
  }: {
    connectedAccount: Pick<
      ConnectedAccountEntity,
      'scope' | 'userWorkspaceId' | 'provider'
    >;
    userWorkspaceId: string;
  }): Promise<boolean> {
    if (connectedAccount.userWorkspaceId === userWorkspaceId) {
      return true;
    }

    switch (connectedAccount.scope) {
      case 'WORKSPACE':
        return this.settingPermissionsService.hasPermissionFlag({
          authContext: workspaceAuthContextStorage.getStore(),
          permissionFlag: getConnectedAccountAdministrationPermissionFlag(
            connectedAccount.provider,
          ),
        });
      case 'USER':
        return false;
      default:
        return assertUnreachable(connectedAccount.scope);
    }
  }

  async verifyAdministrableByCaller({
    id,
    userWorkspaceId,
    workspaceId,
  }: {
    id: string;
    userWorkspaceId: string;
    workspaceId: string;
  }): Promise<ConnectedAccountEntity> {
    const connectedAccount = await this.findByIdOrThrow({ id, workspaceId });

    const isAdministrableByCaller = await this.isAdministrableByCaller({
      connectedAccount,
      userWorkspaceId,
    });

    if (!isAdministrableByCaller) {
      throw new ConnectedAccountException(
        `Connected account ${id} cannot be administered by user workspace ${userWorkspaceId}`,
        ConnectedAccountExceptionCode.CONNECTED_ACCOUNT_OWNERSHIP_VIOLATION,
      );
    }

    return connectedAccount;
  }

  private async findByIdOrThrow({
    id,
    workspaceId,
  }: {
    id: string;
    workspaceId: string;
  }): Promise<ConnectedAccountEntity> {
    const connectedAccount = await this.repository.findOne({
      where: { id, workspaceId },
    });

    if (!isDefined(connectedAccount)) {
      throw new ConnectedAccountException(
        `Connected account ${id} not found`,
        ConnectedAccountExceptionCode.CONNECTED_ACCOUNT_NOT_FOUND,
      );
    }

    return connectedAccount;
  }

  async findAllForWorkflowStepResolution({
    workspaceId,
  }: {
    workspaceId: string;
  }): Promise<ConnectedAccountForWorkflowStepResolution[]> {
    return this.repository.find({
      where: { workspaceId },
      relations: { calendarChannels: true },
      select: {
        id: true,
        handle: true,
        provider: true,
        connectionParameters: true,
        archivedAt: true,
        scopes: true,
        scope: true,
        calendarChannels: { id: true, isSyncEnabled: true },
      },
      order: { createdAt: 'ASC', id: 'ASC' },
    });
  }

  async hasOwnMailOrCalendarAccount({
    workspaceId,
    userWorkspaceId,
  }: {
    workspaceId: string;
    userWorkspaceId: string;
  }): Promise<boolean> {
    const ownActiveConnectedAccount = {
      workspaceId,
      userWorkspaceId,
      archivedAt: IsNull(),
    };

    const [hasEmailChannel, hasCalendarChannel] = await Promise.all([
      this.messageChannelRepository.exists({
        where: {
          workspaceId,
          type: MessageChannelType.EMAIL,
          connectedAccount: ownActiveConnectedAccount,
        },
      }),
      this.calendarChannelRepository.exists({
        where: { workspaceId, connectedAccount: ownActiveConnectedAccount },
      }),
    ]);

    return hasEmailChannel || hasCalendarChannel;
  }

  async getUserConnectedAccountIds({
    userWorkspaceId,
    workspaceId,
  }: {
    userWorkspaceId: string;
    workspaceId: string;
  }): Promise<string[]> {
    const accounts = await this.repository.find({
      where: { userWorkspaceId, workspaceId },
      select: ['id'],
    });

    return accounts.map((account) => account.id);
  }

  async getWorkspaceSharedConnectedAccountIds({
    workspaceId,
  }: {
    workspaceId: string;
  }): Promise<string[]> {
    const accounts = await this.repository.find({
      where: { workspaceId, scope: 'WORKSPACE', archivedAt: IsNull() },
      select: ['id'],
    });

    return accounts.map((account) => account.id);
  }

  async create(
    data: Partial<ConnectedAccountEntity> & {
      workspaceId: string;
      handle: string;
      provider: string;
      userWorkspaceId: string;
    },
  ): Promise<ConnectedAccountEntity> {
    const entity = this.repository.create(data);

    return this.repository.save(entity);
  }

  async update({
    id,
    workspaceId,
    data,
  }: {
    id: string;
    workspaceId: string;
    data: Partial<ConnectedAccountEntity>;
  }): Promise<ConnectedAccountEntity> {
    await this.repository.update(
      { id, workspaceId },
      data as Record<string, unknown>,
    );

    return this.repository.findOneOrFail({ where: { id, workspaceId } });
  }

  async transferOwnership({
    fromUserWorkspaceId,
    toUserWorkspaceId,
    workspaceId,
  }: {
    fromUserWorkspaceId: string;
    toUserWorkspaceId: string;
    workspaceId: string;
  }): Promise<void> {
    const connectedAccounts = await this.repository.find({
      where: { userWorkspaceId: fromUserWorkspaceId, workspaceId },
    });

    if (connectedAccounts.length === 0) {
      return;
    }

    const connectedAccountIds = connectedAccounts.map((account) => account.id);

    const [messageChannels, calendarChannels] = await Promise.all([
      this.messageChannelRepository.find({
        where: { connectedAccountId: In(connectedAccountIds), workspaceId },
        select: { id: true },
      }),
      this.calendarChannelRepository.find({
        where: { connectedAccountId: In(connectedAccountIds), workspaceId },
        select: { id: true },
      }),
    ]);

    await this.stopWebhookSubscriptions({
      messageChannels,
      calendarChannels,
      workspaceId,
    }).catch((error) =>
      this.logger.warn(
        `WorkspaceId: ${workspaceId} Failed to stop webhook subscriptions while transferring connected accounts from ${fromUserWorkspaceId}`,
        error,
      ),
    );

    const latestConnectedAccounts = await this.runOnDisconnectHooksAndReload({
      connectedAccounts: connectedAccounts.filter(
        ({ archivedAt }) => !isDefined(archivedAt),
      ),
      workspaceId,
    });

    await this.repository.manager.transaction(async (entityManager) => {
      await entityManager.update(
        ConnectedAccountEntity,
        { id: In(connectedAccountIds), workspaceId },
        {
          userWorkspaceId: toUserWorkspaceId,
          accessToken: null,
          refreshToken: null,
          connectionParameters: null,
        },
      );

      await entityManager.update(
        ConnectedAccountEntity,
        { id: In(connectedAccountIds), workspaceId, archivedAt: IsNull() },
        { archivedAt: new Date() },
      );

      await entityManager.update(
        MessageChannelEntity,
        { connectedAccountId: In(connectedAccountIds), workspaceId },
        { isSyncEnabled: false },
      );

      await entityManager.update(
        CalendarChannelEntity,
        { connectedAccountId: In(connectedAccountIds), workspaceId },
        { isSyncEnabled: false },
      );

      await entityManager.update(
        MessageChannelEntity,
        {
          connectedAccountId: In(connectedAccountIds),
          workspaceId,
          webhookSubscriptionStatus: WebhookSubscriptionStatus.PENDING,
        },
        { webhookSubscriptionStatus: WebhookSubscriptionStatus.EXPIRED },
      );

      await entityManager.update(
        CalendarChannelEntity,
        {
          connectedAccountId: In(connectedAccountIds),
          workspaceId,
          webhookSubscriptionStatus: WebhookSubscriptionStatus.PENDING,
        },
        { webhookSubscriptionStatus: WebhookSubscriptionStatus.EXPIRED },
      );
    });

    this.emitConnectionChanged({ connectedAccounts, workspaceId });
    await this.channelVisibilityRuleSyncSchedulerService.scheduleSync(
      workspaceId,
    );

    for (const latestConnectedAccount of latestConnectedAccounts) {
      await this.appOAuthRevokeService.revokeIfApp(latestConnectedAccount);
    }
  }

  async disconnect({
    id,
    workspaceId,
  }: {
    id: string;
    workspaceId: string;
  }): Promise<ConnectedAccountEntity> {
    const connectedAccount = await this.repository.findOneOrFail({
      where: { id, workspaceId },
    });

    const latestConnectedAccounts = await this.runOnDisconnectHooksAndReload({
      connectedAccounts: [connectedAccount],
      workspaceId,
    });

    for (const latestConnectedAccount of latestConnectedAccounts) {
      await this.appOAuthRevokeService.revokeIfApp(latestConnectedAccount);
    }

    const [messageChannels, calendarChannels] = await Promise.all([
      this.messageChannelRepository.find({
        where: { connectedAccountId: id, workspaceId },
        select: { id: true },
      }),
      this.calendarChannelRepository.find({
        where: { connectedAccountId: id, workspaceId },
        select: { id: true },
      }),
    ]);

    await this.stopWebhookSubscriptions({
      messageChannels,
      calendarChannels,
      workspaceId,
    }).catch((error) =>
      this.logger.warn(
        `WorkspaceId: ${workspaceId} Failed to stop webhook subscriptions while disconnecting connected account ${id}`,
        error,
      ),
    );

    await this.repository.manager.transaction(async (entityManager) => {
      await entityManager.update(
        ConnectedAccountEntity,
        { id, workspaceId },
        {
          accessToken: null,
          refreshToken: null,
          connectionParameters: null,
          authFailedAt: null,
          authFailedReason: null,
        },
      );

      await entityManager.update(
        ConnectedAccountEntity,
        { id, workspaceId, archivedAt: IsNull() },
        { archivedAt: new Date() },
      );

      await entityManager.update(
        MessageChannelEntity,
        { connectedAccountId: id, workspaceId },
        { isSyncEnabled: false },
      );

      await entityManager.update(
        CalendarChannelEntity,
        { connectedAccountId: id, workspaceId },
        { isSyncEnabled: false },
      );

      await entityManager.update(
        MessageChannelEntity,
        {
          connectedAccountId: id,
          workspaceId,
          webhookSubscriptionStatus: WebhookSubscriptionStatus.PENDING,
        },
        { webhookSubscriptionStatus: WebhookSubscriptionStatus.EXPIRED },
      );

      await entityManager.update(
        CalendarChannelEntity,
        {
          connectedAccountId: id,
          workspaceId,
          webhookSubscriptionStatus: WebhookSubscriptionStatus.PENDING,
        },
        { webhookSubscriptionStatus: WebhookSubscriptionStatus.EXPIRED },
      );
    });

    this.emitConnectionChanged({
      connectedAccounts: [connectedAccount],
      workspaceId,
    });

    return this.repository.findOneOrFail({ where: { id, workspaceId } });
  }

  async deleteManyByConnectionProviderIds({
    connectionProviderIds,
    workspaceId,
  }: {
    connectionProviderIds: string[];
    workspaceId: string;
  }): Promise<void> {
    const connectedAccounts = await this.repository.find({
      where: { connectionProviderId: In(connectionProviderIds), workspaceId },
      select: { id: true },
    });

    await this.deleteMany({
      ids: connectedAccounts.map(({ id }) => id),
      workspaceId,
    });
  }

  async delete({
    id,
    workspaceId,
  }: {
    id: string;
    workspaceId: string;
  }): Promise<ConnectedAccountEntity> {
    const connectedAccount = await this.repository.findOneOrFail({
      where: { id, workspaceId },
    });

    await this.deleteMany({ ids: [id], workspaceId });

    return connectedAccount;
  }

  async deleteMany({
    ids,
    workspaceId,
  }: {
    ids: string[];
    workspaceId: string;
  }): Promise<void> {
    if (ids.length === 0) {
      return;
    }

    const connectedAccounts = await this.repository.find({
      where: { id: In(ids), workspaceId },
    });

    if (connectedAccounts.length === 0) {
      return;
    }

    const connectedAccountIds = connectedAccounts.map(({ id }) => id);

    const [messageChannels, calendarChannels] = await Promise.all([
      this.messageChannelRepository.find({
        where: { connectedAccountId: In(connectedAccountIds), workspaceId },
        select: { id: true },
      }),
      this.calendarChannelRepository.find({
        where: { connectedAccountId: In(connectedAccountIds), workspaceId },
        select: { id: true },
      }),
    ]);

    this.logger.log(
      `WorkspaceId: ${workspaceId} Deleting ${connectedAccounts.length} connected account(s) with ${messageChannels.length} message channel(s) and ${calendarChannels.length} calendar channel(s)`,
    );

    const latestConnectedAccounts = await this.runOnDisconnectHooksAndReload({
      connectedAccounts,
      workspaceId,
    });

    await this.stopWebhookSubscriptions({
      messageChannels,
      calendarChannels,
      workspaceId,
    });

    for (const latestConnectedAccount of latestConnectedAccounts) {
      await this.appOAuthRevokeService.revokeIfApp(latestConnectedAccount);
    }

    await this.repository.delete({ id: In(connectedAccountIds), workspaceId });

    await this.channelVisibilityRuleSyncSchedulerService.scheduleSync(
      workspaceId,
    );

    this.workspaceEventEmitter.emitCustomBatchEvent<MessageChannelDeletedEvent>(
      MESSAGE_CHANNEL_DELETED_EVENT,
      messageChannels.map((messageChannel) => ({
        messageChannelId: messageChannel.id,
      })),
      workspaceId,
    );

    this.workspaceEventEmitter.emitCustomBatchEvent<CalendarChannelDeletedEvent>(
      CALENDAR_CHANNEL_DELETED_EVENT,
      calendarChannels.map((calendarChannel) => ({
        calendarChannelId: calendarChannel.id,
      })),
      workspaceId,
    );

    this.workspaceEventEmitter.emitCustomBatchEvent<ConnectedAccountDeletedEvent>(
      CONNECTED_ACCOUNT_DELETED_EVENT,
      connectedAccounts.map(({ id, userWorkspaceId, applicationId }) => ({
        connectedAccountId: id,
        userWorkspaceId,
        applicationId,
      })),
      workspaceId,
    );
  }

  private emitConnectionChanged({
    connectedAccounts,
    workspaceId,
  }: {
    connectedAccounts: Pick<ConnectedAccountEntity, 'id' | 'applicationId'>[];
    workspaceId: string;
  }): void {
    const events = connectedAccounts.flatMap(({ id, applicationId }) =>
      isDefined(applicationId)
        ? [{ connectedAccountId: id, applicationId }]
        : [],
    );

    if (!isNonEmptyArray(events)) {
      return;
    }

    this.workspaceEventEmitter.emitCustomBatchEvent<ConnectedAccountConnectionChangedEvent>(
      CONNECTED_ACCOUNT_CONNECTION_CHANGED_EVENT,
      events,
      workspaceId,
    );
  }

  private async runOnDisconnectHooksAndReload({
    connectedAccounts,
    workspaceId,
  }: {
    connectedAccounts: Pick<
      ConnectedAccountEntity,
      'id' | 'connectionProviderId'
    >[];
    workspaceId: string;
  }): Promise<ConnectedAccountEntity[]> {
    if (connectedAccounts.length === 0) {
      return [];
    }

    for (const { id, connectionProviderId } of connectedAccounts) {
      if (isDefined(connectionProviderId)) {
        await this.connectionProviderLifecycleHookService.runOnDisconnect({
          connectionProviderId,
          workspaceId,
          connectedAccountId: id,
        });
      }
    }

    return this.repository.find({
      where: { id: In(connectedAccounts.map(({ id }) => id)), workspaceId },
    });
  }

  private async stopWebhookSubscriptions({
    messageChannels,
    calendarChannels,
    workspaceId,
  }: {
    messageChannels: Pick<MessageChannelEntity, 'id'>[];
    calendarChannels: Pick<CalendarChannelEntity, 'id'>[];
    workspaceId: string;
  }): Promise<void> {
    await Promise.all([
      ...messageChannels.map(({ id: messageChannelId }) =>
        this.messagingWebhookSubscriptionService.deleteSubscription(
          messageChannelId,
          workspaceId,
        ),
      ),
      ...calendarChannels.map(({ id: calendarChannelId }) =>
        this.calendarWebhookSubscriptionService.deleteSubscription(
          calendarChannelId,
          workspaceId,
        ),
      ),
    ]);
  }
}
