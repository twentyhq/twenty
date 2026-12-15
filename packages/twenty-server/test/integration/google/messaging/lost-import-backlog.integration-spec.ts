import {
  ConnectedAccountProvider,
  MessageChannelSyncStage,
  MessageChannelSyncStatus,
} from 'twenty-shared/types';

import { type CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';

import { getGmailMessageSubject } from 'test/integration/google/mocks/gmail-message-subject.util';
import { gmailMessage } from 'test/integration/google/mocks/gmail-message.util';
import { setupGoogleMock } from 'test/integration/google/mocks/setup-google-mock.util';
import { connectMessagingAccount } from 'test/integration/utils/connect-messaging-account.util';
import { findImportedMessageSubjects } from 'test/integration/utils/find-imported-records.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import { runMessageChannelImport } from 'test/integration/utils/run-message-channel-import.util';
import { runMessageChannelSync } from 'test/integration/utils/run-message-channel-sync.util';

const HANDLE = 'messaging-lost-import-backlog@apple.dev';

describe('Messaging import backlog lost from Redis (integration)', () => {
  const inbox = [gmailMessage()];

  const gmail = setupGoogleMock({ handle: HANDLE, inbox });

  let channel: Awaited<ReturnType<typeof connectMessagingAccount>>;

  const findChannel = () =>
    getCoreRepository<MessageChannelEntity>(
      MessageChannelEntity,
    ).findOneByOrFail({ id: channel.channelId });

  const messagingCache = () =>
    global.app.get<CacheStorageService>(CacheStorageNamespace.ModuleMessaging);

  beforeAll(async () => {
    channel = await connectMessagingAccount({
      provider: ConnectedAccountProvider.GOOGLE,
      handle: HANDLE,
    });

    await runMessageChannelSync(channel.channelId);
  }, 60000);

  afterAll(async () => {
    await channel?.cleanup().catch(() => undefined);
  });

  it('completes the sync when the last full batch emptied the backlog', async () => {
    const { workspaceId, syncCursor } = await findChannel();

    await messagingCache().set(
      `messages-to-import-total:${workspaceId}:${channel.channelId}`,
      800,
    );
    await messagingCache().set(
      `messages-imported:${workspaceId}:${channel.channelId}`,
      800,
    );

    await runMessageChannelImport(channel.channelId);

    const channelAfterImport = await findChannel();

    expect(channelAfterImport.syncStage).toBe(
      MessageChannelSyncStage.MESSAGE_LIST_FETCH_PENDING,
    );
    expect(channelAfterImport.syncStatus).toBe(MessageChannelSyncStatus.ACTIVE);
    expect(channelAfterImport.syncCursor).toBe(syncCursor);
  }, 60000);

  it('imports messages whose backlog Redis lost after the cursor moved past them', async () => {
    const { workspaceId } = await findChannel();
    const lostMessage = gmailMessage();

    inbox.push(lostMessage);
    gmail.serveHistory([]);

    await messagingCache().mdel([
      `messages-to-import:${workspaceId}:${channel.channelId}`,
      `messages-to-import-total:${workspaceId}:${channel.channelId}`,
      `messages-imported:${workspaceId}:${channel.channelId}`,
    ]);

    await runMessageChannelImport(channel.channelId);
    await runMessageChannelSync(channel.channelId);

    const lostSubject = getGmailMessageSubject(lostMessage);

    expect(await findImportedMessageSubjects([lostSubject])).toEqual([
      lostSubject,
    ]);
  }, 60000);
});
