import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import chunk from 'lodash.chunk';
import { isDefined } from 'twenty-shared/utils';
import { In, MoreThanOrEqual, Repository } from 'typeorm';

import {
  MessageChannelPendingGroupEmailsAction,
  MessageChannelSyncStage,
  MessageFolderImportPolicy,
  MessageFolderPendingSyncAction,
} from 'twenty-shared/types';
import { InjectCacheStorage } from 'src/engine/core-modules/cache-storage/decorators/cache-storage.decorator';
import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { MessageChannelSyncStatusService } from 'src/modules/messaging/common/services/message-channel-sync-status.service';
import { type MessageChannelMessageAssociationWorkspaceEntity } from 'src/modules/messaging/common/standard-objects/message-channel-message-association.workspace-entity';
import { MessagingMessageCleanerService } from 'src/modules/messaging/message-cleaner/services/messaging-message-cleaner.service';
import { SyncMessageFoldersService } from 'src/modules/messaging/message-folder-manager/services/sync-message-folders.service';
import { MessagingCursorService } from 'src/modules/messaging/message-import-manager/services/messaging-cursor.service';
import { MessagingGetMessageListService } from 'src/modules/messaging/message-import-manager/services/messaging-get-message-list.service';
import {
  MessageImportExceptionHandlerService,
  MessageImportSyncStep,
} from 'src/modules/messaging/message-import-manager/services/messaging-import-exception-handler.service';
import { MessagingMessagesImportService } from 'src/modules/messaging/message-import-manager/services/messaging-messages-import.service';
import {
  MessagingProcessFolderActionsService,
  type ProcessFolderActionsResult,
} from 'src/modules/messaging/message-import-manager/services/messaging-process-folder-actions.service';
import { MessagingProcessGroupEmailActionsService } from 'src/modules/messaging/message-import-manager/services/messaging-process-group-email-actions.service';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { filterMessageExternalIdsToDelete } from 'src/modules/messaging/message-import-manager/utils/filter-message-external-ids-to-delete.util';
import { isMessageListFullSync } from 'src/modules/messaging/message-import-manager/utils/is-message-list-full-sync.util';

const ONE_WEEK_IN_MILLISECONDS = 7 * 24 * 60 * 60 * 1000;

@Injectable()
export class MessagingMessageListFetchService {
  private readonly logger = new Logger(MessagingMessageListFetchService.name);
  constructor(
    @InjectCacheStorage(CacheStorageNamespace.ModuleMessaging)
    private readonly cacheStorage: CacheStorageService,
    private readonly messageChannelSyncStatusService: MessageChannelSyncStatusService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    @InjectRepository(MessageChannelEntity)
    private readonly messageChannelRepository: Repository<MessageChannelEntity>,
    private readonly messagingGetMessageListService: MessagingGetMessageListService,
    private readonly messageImportErrorHandlerService: MessageImportExceptionHandlerService,
    private readonly messagingMessageCleanerService: MessagingMessageCleanerService,
    private readonly messagingCursorService: MessagingCursorService,
    private readonly messagingMessagesImportService: MessagingMessagesImportService,
    private readonly syncMessageFoldersService: SyncMessageFoldersService,
    private readonly messagingProcessGroupEmailActionsService: MessagingProcessGroupEmailActionsService,
    private readonly messagingProcessFolderActionsService: MessagingProcessFolderActionsService,
  ) {}

  public async processMessageListFetch(
    messageChannel: MessageChannelEntity,
    workspaceId: string,
  ) {
    const authContext = buildSystemAuthContext(workspaceId);

    await this.workspaceOrmManager.executeInWorkspaceContext(
      async () => {
        try {
          const pendingGroupEmailActionsProcessed =
            await this.processPendingGroupEmailActions(
              messageChannel,
              workspaceId,
            );

          const processedfolderActionsResult =
            await this.processPendingFolderActions(messageChannel, workspaceId);

          await this.messageChannelSyncStatusService.markAsMessagesListFetchOngoing(
            [messageChannel.id],
            workspaceId,
          );

          this.logger.log(
            `WorkspaceId: ${workspaceId}, MessageChannelId: ${messageChannel.id} - Processing message list fetch`,
          );

          const freshMessageChannel =
            pendingGroupEmailActionsProcessed ||
            isDefined(processedfolderActionsResult)
              ? await this.messageChannelRepository.findOne({
                  where: {
                    id: messageChannel.id,
                    workspaceId,
                  },
                  relations: { connectedAccount: true, messageFolders: true },
                })
              : messageChannel;

          if (!isDefined(freshMessageChannel)) {
            this.logger.error(
              `WorkspaceId: ${workspaceId}, MessageChannelId: ${messageChannel.id} - Message channel not found`,
            );

            return;
          }

          const messageFolders =
            await this.syncMessageFoldersService.syncMessageFolders({
              messageChannel: freshMessageChannel,
              workspaceId,
            });

          const messageFoldersToSync = messageFolders.filter(
            (folder) =>
              folder.pendingSyncAction === MessageFolderPendingSyncAction.NONE,
          );

          const messageLists =
            await this.messagingGetMessageListService.getMessageLists(
              freshMessageChannel,
              messageFoldersToSync,
            );

          await this.cacheStorage.mdel([
            `messages-to-import:${workspaceId}:${freshMessageChannel.id}`,
            `messages-to-import-total:${workspaceId}:${freshMessageChannel.id}`,
            `messages-imported:${workspaceId}:${freshMessageChannel.id}`,
            `messages-to-import-sync-cursors:${workspaceId}:${freshMessageChannel.id}`,
          ]);

          const messageExternalIds = [
            ...messageLists.flatMap(
              (messageList) => messageList.messageExternalIds,
            ),
            ...(processedfolderActionsResult?.messageExternalIdsToImport ?? []),
          ];

          const messageExternalIdsToDelete = messageLists.flatMap(
            (messageList) => messageList.messageExternalIdsToDelete,
          );

          const isFullSync = isMessageListFullSync({
            messageChannel: freshMessageChannel,
            messageLists,
          });

          let totalMessagesToImportCount = 0;

          this.logger.log(
            `WorkspaceId: ${workspaceId}, MessageChannelId: ${freshMessageChannel.id} - Is full sync: ${isFullSync}, toImportCount: ${messageExternalIds.length}, toDeleteCount: ${messageExternalIdsToDelete.length}`,
          );

          const messageChannelMessageAssociationRepository =
            this.workspaceOrmManager.getRepositoryWithoutPermissionChecks<MessageChannelMessageAssociationWorkspaceEntity>(
              'messageChannelMessageAssociation',
            );

          const messageExternalIdsRemovedFromAFolder = new Set(
            messageExternalIdsToDelete,
          );

          const messageExternalIdsChunks = chunk(messageExternalIds, 200);

          for (const [
            index,
            messageExternalIdsChunk,
          ] of messageExternalIdsChunks.entries()) {
            const existingMessageChannelMessageAssociations =
              await messageChannelMessageAssociationRepository.find({
                where: {
                  messageChannelId: freshMessageChannel.id,
                  messageExternalId: In(messageExternalIdsChunk),
                },
              });

            const existingMessageChannelMessageAssociationsExternalIds =
              existingMessageChannelMessageAssociations.map(
                (messageChannelMessageAssociation) =>
                  messageChannelMessageAssociation.messageExternalId,
              );

            const messageExternalIdsToImport = messageExternalIdsChunk.filter(
              (messageExternalId) =>
                !existingMessageChannelMessageAssociationsExternalIds.includes(
                  messageExternalId,
                ) ||
                messageExternalIdsRemovedFromAFolder.has(messageExternalId),
            );

            if (messageExternalIdsToImport.length) {
              this.logger.debug(
                `messageChannelId: ${freshMessageChannel.id} Adding ${messageExternalIdsToImport.length} message external ids to import in batch ${index + 1}`,
              );

              totalMessagesToImportCount += messageExternalIdsToImport.length;

              await this.cacheStorage.setAdd(
                `messages-to-import:${workspaceId}:${freshMessageChannel.id}`,
                messageExternalIdsToImport,
                ONE_WEEK_IN_MILLISECONDS,
              );
            }
          }

          const syncCursors = messageLists.map(
            ({ nextSyncCursor, folderId }) => ({ nextSyncCursor, folderId }),
          );

          // Under SELECTED_FOLDERS the list misses messages still in the mailbox, e.g. archived in Gmail
          const shouldDeleteMessagesMissingFromList =
            isFullSync &&
            freshMessageChannel.messageFolderImportPolicy ===
              MessageFolderImportPolicy.ALL_FOLDERS;

          const fullSyncMessageChannelMessageAssociationsToDelete =
            shouldDeleteMessagesMissingFromList
              ? await this.computeFullSyncMessageChannelMessageAssociationsToDelete(
                  freshMessageChannel,
                  messageExternalIds,
                )
              : [];

          const allMessageExternalIdsToDelete =
            filterMessageExternalIdsToDelete({
              messageExternalIds,
              messageExternalIdsToDelete: [
                ...messageExternalIdsToDelete,
                ...fullSyncMessageChannelMessageAssociationsToDelete.map(
                  (messageChannelMessageAssociation) =>
                    messageChannelMessageAssociation.messageExternalId,
                ),
              ],
            });

          if (allMessageExternalIdsToDelete.length) {
            this.logger.log(
              `WorkspaceId: ${workspaceId}, MessageChannelId: ${freshMessageChannel.id} - Deleting ${allMessageExternalIdsToDelete.length} message channel message associations`,
            );

            const toDeleteChunks = chunk(allMessageExternalIdsToDelete, 200);

            for (const [index, toDeleteChunk] of toDeleteChunks.entries()) {
              this.logger.debug(
                `messageChannelId: ${freshMessageChannel.id} Deleting ${toDeleteChunk.length} message channel message associations in batch ${index + 1}`,
              );

              await this.messagingMessageCleanerService.deleteMessagesChannelMessageAssociationsAndRelatedOrphans(
                {
                  workspaceId,
                  messageExternalIds: toDeleteChunk,
                  messageChannelId: freshMessageChannel.id,
                },
              );
            }
          }

          this.logger.log(
            `WorkspaceId: ${workspaceId}, MessageChannelId: ${freshMessageChannel.id} - Total messages to import count: ${totalMessagesToImportCount}`,
          );

          if (totalMessagesToImportCount === 0) {
            await this.messagingCursorService.updateCursors(
              freshMessageChannel,
              syncCursors,
              workspaceId,
            );

            await this.messageChannelSyncStatusService.markAsMessageSyncCompleted(
              [freshMessageChannel.id],
              workspaceId,
            );

            return;
          }

          await this.cacheStorage.set(
            `messages-to-import-total:${workspaceId}:${freshMessageChannel.id}`,
            await this.cacheStorage.getSetLength(
              `messages-to-import:${workspaceId}:${freshMessageChannel.id}`,
            ),
            ONE_WEEK_IN_MILLISECONDS,
          );
          await this.cacheStorage.set(
            `messages-imported:${workspaceId}:${freshMessageChannel.id}`,
            0,
            ONE_WEEK_IN_MILLISECONDS,
          );

          await this.messagingCursorService.stageCursors({
            messageChannelId: freshMessageChannel.id,
            workspaceId,
            syncCursors,
          });

          await this.messageChannelRepository.update(
            { id: freshMessageChannel.id, workspaceId },
            { throttleFailureCount: 0, throttleRetryAfter: null },
          );

          this.logger.debug(
            `messageChannelId: ${freshMessageChannel.id} Scheduling direct messages import`,
          );

          await this.messageChannelSyncStatusService.markAsMessagesImportScheduled(
            [freshMessageChannel.id],
            workspaceId,
          );

          await this.messagingMessagesImportService.processMessageBatchImport(
            {
              ...freshMessageChannel,
              syncStage: MessageChannelSyncStage.MESSAGES_IMPORT_SCHEDULED,
            },
            freshMessageChannel.connectedAccount,
            workspaceId,
          );
        } catch (error) {
          await this.messageImportErrorHandlerService.handleDriverException(
            error,
            MessageImportSyncStep.MESSAGE_LIST_FETCH,
            messageChannel,
            workspaceId,
          );
        }
      },
      authContext,
      { lite: true },
    );
  }

  private async processPendingGroupEmailActions(
    messageChannel: MessageChannelEntity,
    workspaceId: string,
  ): Promise<boolean> {
    const hasPendingGroupEmailAction =
      messageChannel.pendingGroupEmailsAction ===
        MessageChannelPendingGroupEmailsAction.GROUP_EMAILS_DELETION ||
      messageChannel.pendingGroupEmailsAction ===
        MessageChannelPendingGroupEmailsAction.GROUP_EMAILS_IMPORT;

    if (!hasPendingGroupEmailAction) {
      return false;
    }

    this.logger.log(
      `messageChannelId: ${messageChannel.id} Processing pending group emails action before message list fetch: ${messageChannel.pendingGroupEmailsAction}`,
    );

    await this.messagingProcessGroupEmailActionsService.processGroupEmailActions(
      messageChannel,
      workspaceId,
    );

    return true;
  }

  private async processPendingFolderActions(
    messageChannel: MessageChannelEntity,
    workspaceId: string,
  ): Promise<ProcessFolderActionsResult | null> {
    const foldersWithPendingActions = messageChannel.messageFolders.filter(
      (folder) =>
        isDefined(folder.pendingSyncAction) &&
        folder.pendingSyncAction !== MessageFolderPendingSyncAction.NONE,
    );

    if (foldersWithPendingActions.length === 0) {
      return null;
    }

    this.logger.log(
      `messageChannelId: ${messageChannel.id} Processing pending folder actions before message list fetch`,
    );

    return this.messagingProcessFolderActionsService.processFolderActions(
      messageChannel,
      foldersWithPendingActions,
      workspaceId,
    );
  }

  private async computeFullSyncMessageChannelMessageAssociationsToDelete(
    messageChannel: Pick<MessageChannelEntity, 'id'>,
    messageExternalIds: string[],
  ) {
    const messageChannelMessageAssociationRepository =
      this.workspaceOrmManager.getRepositoryWithoutPermissionChecks<MessageChannelMessageAssociationWorkspaceEntity>(
        'messageChannelMessageAssociation',
      );

    const fullSyncMessageChannelMessageAssociationsToDelete = [];

    // Set lookup keeps the per-row diff O(1): mailboxes reach 1M+ associations,
    // so an Array.includes here is O(existing * total) and blocks the worker loop.
    const messageExternalIdSet = new Set(messageExternalIds);

    const firstMessageChannelMessageAssociation =
      await messageChannelMessageAssociationRepository.findOne({
        where: {
          messageChannelId: messageChannel.id,
        },
        order: {
          id: 'ASC',
        },
      });

    if (!isDefined(firstMessageChannelMessageAssociation)) {
      this.logger.log(
        `messageChannelId: ${messageChannel.id} Full sync: No message channel message associations found`,
      );

      return [];
    }

    this.logger.log(
      `messageChannelId: ${messageChannel.id} Full sync: First message channel message association id: ${firstMessageChannelMessageAssociation.id}`,
    );

    let nextFirstBatchMessageChannelMessageAssociationId: string | undefined =
      firstMessageChannelMessageAssociation.id;
    let batchIndex = 0;

    while (isDefined(nextFirstBatchMessageChannelMessageAssociationId)) {
      const existingMessageChannelMessageAssociations =
        await messageChannelMessageAssociationRepository.find({
          where: {
            messageChannelId: messageChannel.id,
            id: MoreThanOrEqual(
              nextFirstBatchMessageChannelMessageAssociationId,
            ),
          },
          order: {
            id: 'ASC',
          },
          take: 200,
        });

      const messageChannelMessageAssociationsToDelete =
        existingMessageChannelMessageAssociations.filter(
          (existingMessageChannelMessageAssociation) =>
            isDefined(
              existingMessageChannelMessageAssociation.messageExternalId,
            ) &&
            !messageExternalIdSet.has(
              existingMessageChannelMessageAssociation.messageExternalId,
            ),
        );

      this.logger.log(
        `messageChannelId: ${messageChannel.id} Full sync: Message channel message associations to delete in batch ${batchIndex}: ${messageChannelMessageAssociationsToDelete.length}`,
      );

      fullSyncMessageChannelMessageAssociationsToDelete.push(
        ...messageChannelMessageAssociationsToDelete,
      );

      if (existingMessageChannelMessageAssociations.length < 200) {
        nextFirstBatchMessageChannelMessageAssociationId = undefined;
        break;
      }

      nextFirstBatchMessageChannelMessageAssociationId =
        existingMessageChannelMessageAssociations[
          existingMessageChannelMessageAssociations.length - 1
        ].id;

      batchIndex++;
    }

    return fullSyncMessageChannelMessageAssociationsToDelete;
  }
}
