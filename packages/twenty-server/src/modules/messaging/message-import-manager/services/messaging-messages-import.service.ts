import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isDefined } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { InjectCacheStorage } from 'src/engine/core-modules/cache-storage/decorators/cache-storage.decorator';
import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { WorkspaceInternalImportService } from 'src/engine/core-modules/workspace/services/workspace-internal-import.service';
import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { BlocklistRepository } from 'src/modules/blocklist/repositories/blocklist.repository';
import { EmailAliasManagerService } from 'src/modules/connected-account/email-alias-manager/services/email-alias-manager.service';
import { MessageChannelSyncStatusService } from 'src/modules/messaging/common/services/message-channel-sync-status.service';
import {
  MessageImportDriverException,
  MessageImportDriverExceptionCode,
} from 'src/modules/messaging/message-import-manager/drivers/exceptions/message-import-driver.exception';
import { MessagingGetMessagesService } from 'src/modules/messaging/message-import-manager/services/messaging-get-messages.service';
import {
  MessageImportExceptionHandlerService,
  MessageImportSyncStep,
} from 'src/modules/messaging/message-import-manager/services/messaging-import-exception-handler.service';
import { MessagingSaveMessagesAndEnqueueContactCreationService } from 'src/modules/messaging/message-import-manager/services/messaging-save-messages-and-enqueue-contact-creation.service';
import { filterEmails } from 'src/modules/messaging/message-import-manager/utils/filter-emails.util';
import { MessagingMonitoringService } from 'src/modules/messaging/monitoring/services/messaging-monitoring.service';
import { type WorkspaceMemberWorkspaceEntity } from 'src/modules/workspace-member/standard-objects/workspace-member.workspace-entity';
import { MessageChannelSyncStage } from 'twenty-shared/types';

@Injectable()
export class MessagingMessagesImportService {
  private readonly logger = new Logger(MessagingMessagesImportService.name);

  constructor(
    @InjectCacheStorage(CacheStorageNamespace.ModuleMessaging)
    private readonly cacheStorage: CacheStorageService,
    private readonly messageChannelSyncStatusService: MessageChannelSyncStatusService,
    private readonly saveMessagesAndEnqueueContactCreationService: MessagingSaveMessagesAndEnqueueContactCreationService,
    private readonly messagingMonitoringService: MessagingMonitoringService,
    private readonly blocklistRepository: BlocklistRepository,
    private readonly emailAliasManagerService: EmailAliasManagerService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    @InjectRepository(MessageChannelEntity)
    private readonly messageChannelRepository: Repository<MessageChannelEntity>,
    private readonly messagingGetMessagesService: MessagingGetMessagesService,
    private readonly messageImportErrorHandlerService: MessageImportExceptionHandlerService,
    @InjectRepository(UserWorkspaceEntity)
    private readonly userWorkspaceRepository: Repository<UserWorkspaceEntity>,
    private readonly workspaceInternalImportService: WorkspaceInternalImportService,
    private readonly twentyConfigService: TwentyConfigService,
  ) {}

  async processMessageBatchImport(
    messageChannel: MessageChannelEntity,
    connectedAccount: ConnectedAccountEntity,
    workspaceId: string,
    batchSize?: number,
  ) {
    let messageIdsToFetch: string[] = [];

    const messagesGetBatchSize =
      batchSize ??
      this.twentyConfigService.get('MESSAGING_MESSAGES_GET_BATCH_SIZE');

    const authContext = buildSystemAuthContext(workspaceId);

    await this.workspaceOrmManager.executeInWorkspaceContext(
      async () => {
        try {
          if (
            messageChannel.syncStage !==
            MessageChannelSyncStage.MESSAGES_IMPORT_SCHEDULED
          ) {
            return;
          }

          await this.messagingMonitoringService.track({
            eventName: 'messages_import.started',
            workspaceId,
            connectedAccountId: messageChannel.connectedAccountId,
            messageChannelId: messageChannel.id,
          });

          await this.messageChannelSyncStatusService.markAsMessagesImportOngoing(
            [messageChannel.id],
            workspaceId,
          );

          if (!isDefined(connectedAccount.handleAliases)) {
            connectedAccount.handleAliases =
              await this.emailAliasManagerService.refreshHandleAliases(
                connectedAccount,
                workspaceId,
              );
          }

          messageIdsToFetch = await this.cacheStorage.setPop(
            `messages-to-import:${workspaceId}:${messageChannel.id}`,
            messagesGetBatchSize,
          );

          if (!messageIdsToFetch?.length) {
            const importProgress =
              await this.messageChannelSyncStatusService.getImportProgress({
                messageChannelId: messageChannel.id,
                workspaceId,
              });

            // The cursor already moved past this backlog, so if Redis lost it
            // (flush on restart, eviction, TTL) only a full resync gets it back
            if (importProgress !== 100) {
              this.logger.warn(
                `WorkspaceId: ${workspaceId}, MessageChannelId: ${messageChannel.id} - Messages to import were lost before being imported, resetting for a full resync`,
              );

              await this.messageChannelSyncStatusService.resetAndMarkAsMessagesListFetchPending(
                [messageChannel.id],
                workspaceId,
              );

              return;
            }

            await this.messageChannelSyncStatusService.markAsMessageSyncCompleted(
              [messageChannel.id],
              workspaceId,
            );

            return await this.trackMessageImportCompleted(
              messageChannel,
              workspaceId,
            );
          }

          const allMessages =
            await this.messagingGetMessagesService.getMessages(
              messageIdsToFetch,
              connectedAccount,
              messageChannel,
            );

          const messageFolders = messageChannel.messageFolders ?? [];
          const foldersWithExternalId = messageFolders.filter(
            (folder): folder is typeof folder & { externalId: string } =>
              isDefined(folder.externalId),
          );

          const folderExternalToInternalMap = new Map<string, string>(
            foldersWithExternalId.map((folder) => [
              folder.externalId,
              folder.id,
            ]),
          );

          for (const message of allMessages) {
            const externalFolderIds = message.messageFolderExternalIds ?? [];

            message.messageFolderIds = externalFolderIds
              .map((externalId) => folderExternalToInternalMap.get(externalId))
              .filter(isDefined);
          }

          const userWorkspace = await this.userWorkspaceRepository.findOne({
            where: {
              id: connectedAccount.userWorkspaceId,
            },
          });

          const workspaceMemberRepository =
            this.workspaceOrmManager.getRepositoryWithoutPermissionChecks<WorkspaceMemberWorkspaceEntity>(
              'workspaceMember',
            );

          const workspaceMember = userWorkspace
            ? await workspaceMemberRepository.findOne({
                where: { userId: userWorkspace.userId },
              })
            : null;

          const blocklist =
            await this.blocklistRepository.getEntriesApplicableToWorkspaceMember(
              {
                workspaceMemberId: workspaceMember?.id ?? null,
                workspaceId,
              },
            );

          if (!isDefined(messageChannel.handle)) {
            throw new MessageImportDriverException(
              'Message channel handle is required',
              MessageImportDriverExceptionCode.CHANNEL_MISCONFIGURED,
            );
          }

          if (!isDefined(connectedAccount.handleAliases)) {
            throw new MessageImportDriverException(
              'Message channel handle is required',
              MessageImportDriverExceptionCode.CHANNEL_MISCONFIGURED,
            );
          }

          const isInternalImportEnabled =
            await this.workspaceInternalImportService.isInternalImportEnabled({
              workspaceId,
            });

          const messagesToSave = filterEmails(
            messageChannel.handle,
            [...connectedAccount.handleAliases],
            allMessages,
            blocklist
              .map((blocklistItem) => blocklistItem.handle)
              .filter(isDefined),
            messageChannel.excludeGroupEmails,
            isInternalImportEnabled,
          );

          if (messagesToSave.length > 0) {
            await this.saveMessagesAndEnqueueContactCreationService.saveMessagesAndEnqueueContactCreation(
              {
                messagesToSave,
                messageChannel,
                connectedAccount,
                workspaceId,
                folderLinkUpdate: 'replace',
              },
            );
          }

          const isLastBatch = messageIdsToFetch.length < messagesGetBatchSize;

          if (isLastBatch) {
            await this.messageChannelSyncStatusService.markAsMessageSyncCompleted(
              [messageChannel.id],
              workspaceId,
            );
          } else {
            await this.messageChannelSyncStatusService.markAsMessagesImportPending(
              [messageChannel.id],
              workspaceId,
            );
          }

          await this.messageChannelRepository.update(
            { id: messageChannel.id, workspaceId },
            {
              throttleFailureCount: 0,
              throttleRetryAfter: null,
              syncStageStartedAt: null,
            },
          );

          if (!isLastBatch) {
            await this.cacheStorage.incrBy(
              `messages-imported:${workspaceId}:${messageChannel.id}`,
              messageIdsToFetch.length,
            );
          }

          return await this.trackMessageImportCompleted(
            messageChannel,
            workspaceId,
          );
        } catch (error) {
          this.logger.error(
            `WorkspaceId: ${workspaceId}, MessageChannelId: ${messageChannel.id} - Error (${error.code}) importing messages: ${error.message}`,
          );
          await this.cacheStorage.setAdd(
            `messages-to-import:${workspaceId}:${messageChannel.id}`,
            messageIdsToFetch,
          );

          await this.messageImportErrorHandlerService.handleDriverException(
            error,
            MessageImportSyncStep.MESSAGES_IMPORT_ONGOING,
            messageChannel,
            workspaceId,
          );

          return await this.trackMessageImportCompleted(
            messageChannel,
            workspaceId,
          );
        }
      },
      authContext,
      { lite: true },
    );
  }

  private async trackMessageImportCompleted(
    messageChannel: MessageChannelEntity,
    workspaceId: string,
  ) {
    await this.messagingMonitoringService.track({
      eventName: 'messages_import.completed',
      workspaceId,
      connectedAccountId: messageChannel.connectedAccountId,
      messageChannelId: messageChannel.id,
    });
  }
}
