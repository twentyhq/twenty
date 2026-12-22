import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import {
  CalendarChannelSyncStage,
  type CalendarChannelVisibility,
  ConnectedAccountProvider,
  MessageChannelSyncStage,
  MessageChannelSyncStatus,
  type MessageChannelVisibility,
  WebhookSubscriptionChannelType,
} from 'twenty-shared/types';
import { v4 } from 'uuid';
import { EntityManager, Repository } from 'typeorm';

import { ChannelVisibilityRuleSyncSchedulerService } from 'src/engine/permissions/channel-visibility/services/channel-visibility-rule-sync-scheduler.service';
import {
  AuthException,
  AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';
import { type PlaintextString } from 'src/engine/core-modules/secret-encryption/branded-strings/plaintext-string.type';
import { CreateCalendarChannelService } from 'src/engine/core-modules/auth/services/create-calendar-channel.service';
import { CreateConnectedAccountService } from 'src/engine/core-modules/auth/services/create-connected-account.service';
import { CreateMessageChannelService } from 'src/engine/core-modules/auth/services/create-message-channel.service';
import { GoogleApiScopesService } from 'src/engine/core-modules/auth/services/google-apis-scopes';
import { GoogleApisServiceAvailabilityService } from 'src/engine/core-modules/auth/services/google-apis-service-availability.service';
import { UpdateConnectedAccountOnReconnectService } from 'src/engine/core-modules/auth/services/update-connected-account-on-reconnect.service';
import { SyncMessageFoldersService } from 'src/modules/messaging/message-folder-manager/services/sync-message-folders.service';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { CONNECTED_ACCOUNT_HANDLES_ADDED_EVENT } from 'src/engine/metadata-modules/connected-account/constants/connected-account-handles-added.constant';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { type ConnectedAccountHandlesAddedEvent } from 'src/engine/metadata-modules/connected-account/types/connected-account-handles-added.type';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceEventEmitter } from 'src/engine/workspace-event-emitter/workspace-event-emitter';
import {
  CalendarEventListFetchJob,
  type CalendarEventListFetchJobData,
} from 'src/modules/calendar/calendar-event-import-manager/jobs/calendar-event-list-fetch.job';
import { CalendarChannelSyncStatusService } from 'src/modules/calendar/common/services/calendar-channel-sync-status.service';
import { EmailAliasManagerService } from 'src/modules/connected-account/email-alias-manager/services/email-alias-manager.service';
import { AccountsToReconnectService } from 'src/modules/connected-account/services/accounts-to-reconnect.service';
import { WEBHOOK_SUBSCRIPTION_JOB_RETRY_LIMIT } from 'src/modules/connected-account/webhook-subscription-manager/constants/webhook-subscription-job-retry-limit.constant';
import {
  CreateWebhookSubscriptionJob,
  type CreateWebhookSubscriptionJobData,
} from 'src/modules/connected-account/webhook-subscription-manager/jobs/create-webhook-subscription.job';

import { MessageChannelSyncStatusService } from 'src/modules/messaging/common/services/message-channel-sync-status.service';
import {
  MessagingMessageListFetchJob,
  type MessagingMessageListFetchJobData,
} from 'src/modules/messaging/message-import-manager/jobs/messaging-message-list-fetch.job';
import { OnboardingRecentMessagesImportService } from 'src/modules/onboarding-recent-messages-import/services/onboarding-recent-messages-import.service';
import { isDefined } from 'twenty-shared/utils';

@Injectable()
export class GoogleAPIsService {
  private readonly logger = new Logger(GoogleAPIsService.name);

  constructor(
    private readonly channelVisibilityRuleSyncSchedulerService: ChannelVisibilityRuleSyncSchedulerService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    @InjectMessageQueue(MessageQueue.messagingQueue)
    private readonly messageQueueService: MessageQueueService,
    @InjectMessageQueue(MessageQueue.calendarQueue)
    private readonly calendarQueueService: MessageQueueService,
    @InjectMessageQueue(MessageQueue.webhookQueue)
    private readonly webhookQueueService: MessageQueueService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly accountsToReconnectService: AccountsToReconnectService,
    private readonly createMessageChannelService: CreateMessageChannelService,
    private readonly messagingChannelSyncStatusService: MessageChannelSyncStatusService,
    private readonly calendarChannelSyncStatusService: CalendarChannelSyncStatusService,
    private readonly createCalendarChannelService: CreateCalendarChannelService,
    private readonly createConnectedAccountService: CreateConnectedAccountService,
    private readonly updateConnectedAccountOnReconnectService: UpdateConnectedAccountOnReconnectService,
    private readonly googleApiScopesService: GoogleApiScopesService,
    private readonly googleApisServiceAvailabilityService: GoogleApisServiceAvailabilityService,
    private readonly onboardingRecentMessagesImportService: OnboardingRecentMessagesImportService,
    private readonly syncMessageFoldersService: SyncMessageFoldersService,
    private readonly emailAliasManagerService: EmailAliasManagerService,
    private readonly workspaceEventEmitter: WorkspaceEventEmitter,
    @InjectRepository(ConnectedAccountEntity)
    private readonly connectedAccountRepository: Repository<ConnectedAccountEntity>,
    @InjectRepository(UserWorkspaceEntity)
    private readonly userWorkspaceRepository: Repository<UserWorkspaceEntity>,
    @InjectRepository(MessageChannelEntity)
    private readonly messageChannelRepository: Repository<MessageChannelEntity>,
    @InjectRepository(CalendarChannelEntity)
    private readonly calendarChannelRepository: Repository<CalendarChannelEntity>,
  ) {}

  async refreshGoogleRefreshToken(input: {
    handle: string;
    userId: string;
    workspaceMemberId: string;
    workspaceId: string;
    accessToken: PlaintextString;
    refreshToken: PlaintextString;
    calendarVisibility: CalendarChannelVisibility | undefined;
    messageVisibility: MessageChannelVisibility | undefined;
    skipMessageChannelConfiguration?: boolean;
  }): Promise<string> {
    const {
      handle,
      workspaceId,
      userId,
      workspaceMemberId,
      calendarVisibility,
      messageVisibility,
      skipMessageChannelConfiguration,
    } = input;

    const isCalendarEnabled = this.twentyConfigService.get(
      'CALENDAR_PROVIDER_GOOGLE_ENABLED',
    );

    const isMessagingEnabled = this.twentyConfigService.get(
      'MESSAGING_PROVIDER_GMAIL_ENABLED',
    );

    const { scopes, isValid } =
      await this.googleApiScopesService.getScopesFromGoogleAccessTokenAndCheckIfExpectedScopesArePresent(
        input.accessToken,
      );

    if (!isValid) {
      throw new AuthException(
        'Unable to connect: Please ensure all permissions are granted',
        AuthExceptionCode.INSUFFICIENT_SCOPES,
      );
    }

    const { isMessagingAvailable, isCalendarAvailable } =
      await this.googleApisServiceAvailabilityService.checkServicesAvailability(
        input.accessToken,
      );

    if (!isMessagingAvailable && !isCalendarAvailable) {
      throw new AuthException(
        'Unable to connect: Your Google account does not have access to Gmail or Calendar. Please contact your workspace administrator.',
        AuthExceptionCode.INSUFFICIENT_SCOPES,
      );
    }

    const authContext = buildSystemAuthContext(workspaceId);

    return this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const userWorkspace = await this.userWorkspaceRepository.findOne({
        where: { userId, workspaceId },
      });

      if (!isDefined(userWorkspace)) {
        throw new AuthException(
          `User workspace not found for user ${userId} in workspace ${workspaceId}`,
          AuthExceptionCode.INVALID_INPUT,
        );
      }

      const userWorkspaceId = userWorkspace.id;

      const connectedAccount = await this.connectedAccountRepository.findOne({
        where: {
          handle,
          userWorkspaceId,
          workspaceId,
          provider: ConnectedAccountProvider.GOOGLE,
        },
      });

      const existingAccountId = connectedAccount?.id;
      const newOrExistingConnectedAccountId = existingAccountId ?? v4();
      const wasArchived = isDefined(connectedAccount?.archivedAt);

      const existingMessageChannels = await this.messageChannelRepository.find({
        where: {
          connectedAccountId: newOrExistingConnectedAccountId,
          workspaceId,
        },
      });

      const existingCalendarChannels =
        await this.calendarChannelRepository.find({
          where: {
            connectedAccountId: newOrExistingConnectedAccountId,
            workspaceId,
          },
        });

      await this.messageChannelRepository.manager.transaction(
        async (transactionManager: EntityManager) => {
          await this.createConnectedAccountService.createConnectedAccount({
            workspaceId,
            connectedAccountId: newOrExistingConnectedAccountId,
            handle,
            provider: ConnectedAccountProvider.GOOGLE,
            accessToken: input.accessToken,
            refreshToken: input.refreshToken,
            accountOwnerId: workspaceMemberId,
            scopes,
            transactionManager,
          });

          if (existingAccountId) {
            await this.updateConnectedAccountOnReconnectService.updateConnectedAccountOnReconnect(
              {
                workspaceId,
                connectedAccountId: newOrExistingConnectedAccountId,
                accessToken: input.accessToken,
                refreshToken: input.refreshToken,
                scopes,
                transactionManager,
              },
            );

            await this.accountsToReconnectService.removeAccountToReconnect(
              userId,
              workspaceId,
              newOrExistingConnectedAccountId,
            );
          }

          if (
            isMessagingEnabled &&
            isMessagingAvailable &&
            existingMessageChannels.length === 0
          ) {
            await this.createMessageChannelService.createMessageChannel({
              workspaceId,
              connectedAccountId: newOrExistingConnectedAccountId,
              handle,
              messageVisibility,
              skipMessageChannelConfiguration,
              transactionManager,
            });
          }

          if (
            isCalendarEnabled &&
            isCalendarAvailable &&
            existingCalendarChannels.length === 0
          ) {
            await this.createCalendarChannelService.createCalendarChannel({
              workspaceId,
              connectedAccountId: newOrExistingConnectedAccountId,
              handle,
              calendarVisibility,
              skipMessageChannelConfiguration,
              transactionManager,
            });
          }

          if (
            wasArchived &&
            isMessagingEnabled &&
            isMessagingAvailable &&
            existingMessageChannels.length > 0
          ) {
            await transactionManager.getRepository(MessageChannelEntity).update(
              {
                connectedAccountId: newOrExistingConnectedAccountId,
                workspaceId,
              },
              { isSyncEnabled: true },
            );
          }

          if (
            wasArchived &&
            isCalendarEnabled &&
            isCalendarAvailable &&
            existingCalendarChannels.length > 0
          ) {
            await transactionManager
              .getRepository(CalendarChannelEntity)
              .update(
                {
                  connectedAccountId: newOrExistingConnectedAccountId,
                  workspaceId,
                },
                { isSyncEnabled: true },
              );
          }
        },
      );

      this.workspaceEventEmitter.emitCustomBatchEvent<ConnectedAccountHandlesAddedEvent>(
        CONNECTED_ACCOUNT_HANDLES_ADDED_EVENT,
        [
          {
            connectedAccountId: newOrExistingConnectedAccountId,
            userWorkspaceId,
          },
        ],
        workspaceId,
      );

      await this.channelVisibilityRuleSyncSchedulerService.scheduleSync(
        workspaceId,
      );

      if (isMessagingEnabled && isMessagingAvailable) {
        const connectedAccountForAliases =
          await this.connectedAccountRepository.findOne({
            where: { id: newOrExistingConnectedAccountId, workspaceId },
          });

        if (isDefined(connectedAccountForAliases)) {
          await this.emailAliasManagerService.refreshHandleAliases(
            connectedAccountForAliases,
            workspaceId,
          );
        }
      }

      if (
        isMessagingEnabled &&
        isMessagingAvailable &&
        existingMessageChannels.length === 0
      ) {
        const newMessageChannel = await this.messageChannelRepository.findOne({
          where: {
            connectedAccountId: newOrExistingConnectedAccountId,
            workspaceId,
          },
          relations: ['connectedAccount', 'messageFolders'],
        });

        if (isDefined(newMessageChannel)) {
          await this.syncMessageFoldersService.syncMessageFolders({
            messageChannel: newMessageChannel,
            workspaceId,
          });
        }
      }

      if (isMessagingEnabled) {
        const messageChannels = await this.messageChannelRepository.find({
          where: {
            connectedAccountId: newOrExistingConnectedAccountId,
            workspaceId,
          },
        });

        if (!isMessagingAvailable && messageChannels.length > 0) {
          await this.messagingChannelSyncStatusService.markAsFailed({
            messageChannelIds: messageChannels.map((channel) => channel.id),
            workspaceId,
            syncStatus:
              MessageChannelSyncStatus.FAILED_INSUFFICIENT_PERMISSIONS,
          });
        }

        if (isMessagingAvailable) {
          for (const messageChannel of messageChannels) {
            if (
              messageChannel.syncStage !==
              MessageChannelSyncStage.PENDING_CONFIGURATION
            ) {
              await this.messagingChannelSyncStatusService.resetAndMarkAsMessagesListFetchPending(
                [messageChannel.id],
                workspaceId,
              );
              await this.messageQueueService.add<MessagingMessageListFetchJobData>(
                MessagingMessageListFetchJob.name,
                { workspaceId, messageChannelId: messageChannel.id },
                {
                  workspaceId,
                  isWorkspaceJob: true,
                },
              );
              await this.enqueueWebhookSubscriptionCreation({
                channelType: WebhookSubscriptionChannelType.MESSAGING,
                channelId: messageChannel.id,
                isSyncEnabled: messageChannel.isSyncEnabled,
                workspaceId,
              });
              this.onboardingRecentMessagesImportService
                .importRecentMessages({
                  messageChannelId: messageChannel.id,
                  workspaceId,
                })
                .catch(() => undefined);
            }
          }
        }
      }

      if (isCalendarEnabled) {
        const calendarChannels = await this.calendarChannelRepository.find({
          where: {
            connectedAccountId: newOrExistingConnectedAccountId,
            workspaceId,
          },
        });

        if (!isCalendarAvailable && calendarChannels.length > 0) {
          await this.calendarChannelSyncStatusService.markAsFailedInsufficientPermissionsAndFlushCalendarEventsToImport(
            calendarChannels.map((channel) => channel.id),
            workspaceId,
          );
        }

        if (isCalendarAvailable) {
          for (const calendarChannel of calendarChannels) {
            if (
              calendarChannel.syncStage !==
              CalendarChannelSyncStage.PENDING_CONFIGURATION
            ) {
              await this.calendarChannelSyncStatusService.resetAndMarkAsCalendarEventListFetchPending(
                [calendarChannel.id],
                workspaceId,
              );
              await this.calendarQueueService.add<CalendarEventListFetchJobData>(
                CalendarEventListFetchJob.name,
                { workspaceId, calendarChannelId: calendarChannel.id },
                {
                  workspaceId,
                  isWorkspaceJob: true,
                },
              );
              await this.enqueueWebhookSubscriptionCreation({
                channelType: WebhookSubscriptionChannelType.CALENDAR,
                channelId: calendarChannel.id,
                isSyncEnabled: calendarChannel.isSyncEnabled,
                workspaceId,
              });
            }
          }
        }
      }

      return newOrExistingConnectedAccountId;
    }, authContext);
  }

  private async enqueueWebhookSubscriptionCreation({
    channelType,
    channelId,
    isSyncEnabled,
    workspaceId,
  }: {
    channelType: WebhookSubscriptionChannelType;
    channelId: string;
    isSyncEnabled: boolean;
    workspaceId: string;
  }): Promise<void> {
    if (
      !isSyncEnabled ||
      !this.twentyConfigService.get(
        'IS_CONNECTED_ACCOUNT_WEBHOOK_SUBSCRIPTION_ENABLED',
      )
    ) {
      return;
    }

    try {
      await this.webhookQueueService.add<CreateWebhookSubscriptionJobData>(
        CreateWebhookSubscriptionJob.name,
        { channelType, channelId, workspaceId },
        {
          retryLimit: WEBHOOK_SUBSCRIPTION_JOB_RETRY_LIMIT,
          workspaceId,
          isWorkspaceJob: true,
        },
      );
    } catch (error) {
      this.logger.warn(
        `Failed to enqueue webhook subscription job for ${channelType} channel ${channelId}`,
        error,
      );
    }
  }
}
