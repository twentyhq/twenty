import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isNonEmptyString } from '@sniptt/guards';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { InjectCacheStorage } from 'src/engine/core-modules/cache-storage/decorators/cache-storage.decorator';
import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { MessageFolderEntity } from 'src/engine/metadata-modules/message-folder/entities/message-folder.entity';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { getMessagingImportCacheKeys } from 'src/modules/messaging/common/utils/get-messaging-import-cache-keys.util';
import { isSyncCursorNewer } from 'src/modules/messaging/message-import-manager/utils/is-sync-cursor-newer.util';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';

const ONE_WEEK_IN_MILLISECONDS = 7 * 24 * 60 * 60 * 1000;

type SyncCursorMessageChannel = Pick<MessageChannelEntity, 'id' | 'syncCursor'>;

export type MessageListSyncCursor = {
  nextSyncCursor: string;
  folderId?: string;
};

// Messages to import live only in Redis, so a cursor is saved once all of them are imported
@Injectable()
export class MessagingCursorService {
  constructor(
    @InjectCacheStorage(CacheStorageNamespace.ModuleMessaging)
    private readonly cacheStorage: CacheStorageService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    @InjectRepository(MessageChannelEntity)
    private readonly messageChannelRepository: Repository<MessageChannelEntity>,
    @InjectWorkspaceScopedRepository(MessageFolderEntity)
    private readonly messageFolderRepository: WorkspaceScopedRepository<MessageFolderEntity>,
  ) {}

  public async stageCursors({
    messageChannelId,
    workspaceId,
    syncCursors,
  }: {
    messageChannelId: string;
    workspaceId: string;
    syncCursors: MessageListSyncCursor[];
  }) {
    await this.cacheStorage.set(
      getMessagingImportCacheKeys({ workspaceId, messageChannelId })
        .stagedSyncCursors,
      syncCursors,
      ONE_WEEK_IN_MILLISECONDS,
    );
  }

  public async commitStagedCursorsIfAllMessagesImported({
    messageChannel,
    workspaceId,
  }: {
    messageChannel: SyncCursorMessageChannel;
    workspaceId: string;
  }) {
    const cacheKeys = getMessagingImportCacheKeys({
      workspaceId,
      messageChannelId: messageChannel.id,
    });

    const stagedCursors = await this.cacheStorage.get<MessageListSyncCursor[]>(
      cacheKeys.stagedSyncCursors,
    );

    const [totalMessagesToImportCount, importedMessagesCount] =
      await this.cacheStorage.mget<number>([
        cacheKeys.totalMessagesToImport,
        cacheKeys.importedMessages,
      ]);

    await this.cacheStorage.del(cacheKeys.stagedSyncCursors);

    // A missing counter means Redis lost the import state: leave the cursors where they were
    if (
      !isNonEmptyArray(stagedCursors) ||
      !isDefined(totalMessagesToImportCount) ||
      !isDefined(importedMessagesCount) ||
      importedMessagesCount < totalMessagesToImportCount
    ) {
      return;
    }

    await this.updateCursors({
      messageChannel,
      syncCursors: stagedCursors,
      workspaceId,
    });
  }

  public async updateCursors({
    messageChannel,
    syncCursors,
    workspaceId,
  }: {
    messageChannel: SyncCursorMessageChannel;
    syncCursors: MessageListSyncCursor[];
    workspaceId: string;
  }) {
    for (const syncCursor of syncCursors) {
      await this.updateCursor({ messageChannel, syncCursor, workspaceId });
    }
  }

  private async updateCursor({
    messageChannel,
    syncCursor: { nextSyncCursor, folderId },
    workspaceId,
  }: {
    messageChannel: SyncCursorMessageChannel;
    syncCursor: MessageListSyncCursor;
    workspaceId: string;
  }) {
    const authContext = buildSystemAuthContext(workspaceId);

    await this.workspaceOrmManager.executeInWorkspaceContext(
      async () => {
        if (!isNonEmptyString(folderId)) {
          await this.messageChannelRepository.update(
            { id: messageChannel.id, workspaceId },
            {
              throttleFailureCount: 0,
              throttleRetryAfter: null,
              syncStageStartedAt: null,
              syncCursor: isSyncCursorNewer(
                nextSyncCursor,
                messageChannel.syncCursor,
              )
                ? nextSyncCursor
                : messageChannel.syncCursor,
            },
          );
        } else {
          await this.messageFolderRepository.update(
            workspaceId,
            { id: folderId },
            {
              syncCursor: nextSyncCursor,
            },
          );
          await this.messageChannelRepository.update(
            { id: messageChannel.id, workspaceId },
            {
              throttleFailureCount: 0,
              throttleRetryAfter: null,
              syncStageStartedAt: null,
            },
          );
        }
      },
      authContext,
      { lite: true },
    );
  }
}
