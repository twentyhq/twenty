import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { MessageFolderEntity } from 'src/engine/metadata-modules/message-folder/entities/message-folder.entity';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { getWorkspaceScopedRepositoryToken } from 'src/engine/twenty-orm/workspace-scoped-repository/get-workspace-scoped-repository-token.util';
import { getMessagingImportCacheKeys } from 'src/modules/messaging/common/utils/get-messaging-import-cache-keys.util';
import { MessagingCursorService } from 'src/modules/messaging/message-import-manager/services/messaging-cursor.service';

const WORKSPACE_ID = 'workspace-id';
const MESSAGE_CHANNEL_ID = 'message-channel-id';
const { totalMessagesToImport: TOTAL_KEY, importedMessages: IMPORTED_KEY } =
  getMessagingImportCacheKeys({
    workspaceId: WORKSPACE_ID,
    messageChannelId: MESSAGE_CHANNEL_ID,
  });

describe('MessagingCursorService', () => {
  const messageChannel = { id: MESSAGE_CHANNEL_ID, syncCursor: '100' };

  const values = new Map<string, unknown>();
  const cacheStorage = {
    set: jest.fn(async (key: string, value: unknown) => {
      values.set(key, value);
    }),
    get: jest.fn(async (key: string) => values.get(key)),
    mget: jest.fn(async (keys: string[]) => keys.map((key) => values.get(key))),
    del: jest.fn(async (key: string) => {
      values.delete(key);
    }),
  };
  const messageChannelRepository = { update: jest.fn() };
  const messageFolderRepository = { update: jest.fn() };
  let service: MessagingCursorService;

  beforeEach(async () => {
    jest.clearAllMocks();
    values.clear();

    const module = await Test.createTestingModule({
      providers: [
        MessagingCursorService,
        {
          provide: CacheStorageNamespace.ModuleMessaging,
          useValue: cacheStorage,
        },
        {
          provide: WorkspaceOrmManager,
          useValue: {
            executeInWorkspaceContext: (callback: () => Promise<void>) =>
              callback(),
          },
        },
        {
          provide: getRepositoryToken(MessageChannelEntity),
          useValue: messageChannelRepository,
        },
        {
          provide: getWorkspaceScopedRepositoryToken(MessageFolderEntity),
          useValue: messageFolderRepository,
        },
      ],
    }).compile();

    service = module.get(MessagingCursorService);

    await service.stageCursors({
      messageChannelId: MESSAGE_CHANNEL_ID,
      workspaceId: WORKSPACE_ID,
      syncCursors: [
        { nextSyncCursor: '200' },
        { nextSyncCursor: 'folder-cursor', folderId: 'folder-id' },
      ],
    });
  });

  it('saves the staged cursors once every message is imported', async () => {
    values.set(TOTAL_KEY, 3);
    values.set(IMPORTED_KEY, 3);

    await service.commitStagedCursorsIfAllMessagesImported({
      messageChannel,
      workspaceId: WORKSPACE_ID,
    });

    expect(messageChannelRepository.update).toHaveBeenCalledWith(
      { id: MESSAGE_CHANNEL_ID, workspaceId: WORKSPACE_ID },
      expect.objectContaining({ syncCursor: '200' }),
    );
    expect(messageFolderRepository.update).toHaveBeenCalledWith(
      WORKSPACE_ID,
      { id: 'folder-id' },
      { syncCursor: 'folder-cursor' },
    );
  });

  it('keeps the previous cursors when some messages were never imported', async () => {
    values.set(TOTAL_KEY, 3);
    values.set(IMPORTED_KEY, 2);

    await service.commitStagedCursorsIfAllMessagesImported({
      messageChannel,
      workspaceId: WORKSPACE_ID,
    });

    expect(messageChannelRepository.update).not.toHaveBeenCalled();
    expect(messageFolderRepository.update).not.toHaveBeenCalled();
  });

  it('keeps the previous cursors when the import progress was lost', async () => {
    values.set(IMPORTED_KEY, 3);

    await service.commitStagedCursorsIfAllMessagesImported({
      messageChannel,
      workspaceId: WORKSPACE_ID,
    });

    expect(messageChannelRepository.update).not.toHaveBeenCalled();
  });

  it('commits staged cursors only once', async () => {
    values.set(TOTAL_KEY, 3);
    values.set(IMPORTED_KEY, 3);

    await service.commitStagedCursorsIfAllMessagesImported({
      messageChannel,
      workspaceId: WORKSPACE_ID,
    });

    const updateCountAfterCommit =
      messageChannelRepository.update.mock.calls.length;

    await service.commitStagedCursorsIfAllMessagesImported({
      messageChannel,
      workspaceId: WORKSPACE_ID,
    });

    expect(messageChannelRepository.update).toHaveBeenCalledTimes(
      updateCountAfterCommit,
    );
  });
});
