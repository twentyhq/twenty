import { type gmail_v1 } from 'googleapis';
import {
  ConnectedAccountProvider,
  MessageFolderImportPolicy,
} from 'twenty-shared/types';

import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { type MessageChannelSyncStatusService } from 'src/modules/messaging/common/services/message-channel-sync-status.service';

import { getGmailMessageSubject } from 'test/integration/google/mocks/gmail-message-subject.util';
import { gmailMessage } from 'test/integration/google/mocks/gmail-message.util';
import { setupGoogleMock } from 'test/integration/google/mocks/setup-google-mock.util';
import { connectMessagingAccount } from 'test/integration/utils/connect-messaging-account.util';
import { findImportedMessageSubjects } from 'test/integration/utils/find-imported-records.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import { updateMessageChannel } from 'test/integration/utils/query-messaging.util';
import { runMessageChannelSync } from 'test/integration/utils/run-message-channel-sync.util';

const HANDLE = 'gmail-full-sync-deletion@apple.dev';
const SELECTED_LABEL_IDS = ['INBOX', 'SENT'];

describe('Gmail full sync deletion (integration)', () => {
  const keptMessage = gmailMessage();
  const archivedMessage = gmailMessage();
  const deletedMessage = gmailMessage();
  const inbox = [keptMessage, archivedMessage, deletedMessage];
  const allSubjects = inbox.map(getGmailMessageSubject);

  const gmail = setupGoogleMock({ handle: HANDLE, inbox });

  let channel: Awaited<ReturnType<typeof connectMessagingAccount>>;
  let subjectsAfterFirstSync: string[];
  let subjectsAfterSelectedFoldersFullSync: string[];
  let subjectsAfterAllFoldersFullSync: string[];

  const runFullSync = async ({
    messageFolderImportPolicy,
    listedMessages,
  }: {
    messageFolderImportPolicy: MessageFolderImportPolicy;
    listedMessages: gmail_v1.Schema$Message[];
  }) => {
    await updateMessageChannel(channel.channelId, {
      messageFolderImportPolicy,
    });

    const { workspaceId } = await getCoreRepository<MessageChannelEntity>(
      MessageChannelEntity,
    ).findOneByOrFail({ id: channel.channelId });

    await getAppProviderByClassName<MessageChannelSyncStatusService>(
      'MessageChannelSyncStatusService',
    ).resetAndMarkAsMessagesListFetchPending([channel.channelId], workspaceId);

    gmail.serveMessageList(listedMessages);

    await runMessageChannelSync(channel.channelId);

    return findImportedMessageSubjects(allSubjects);
  };

  beforeAll(async () => {
    channel = await connectMessagingAccount({
      provider: ConnectedAccountProvider.GOOGLE,
      handle: HANDLE,
    });

    await runMessageChannelSync(channel.channelId);

    subjectsAfterFirstSync = await findImportedMessageSubjects(allSubjects);

    archivedMessage.labelIds = [];
    inbox.splice(inbox.indexOf(deletedMessage), 1);

    subjectsAfterSelectedFoldersFullSync = await runFullSync({
      messageFolderImportPolicy: MessageFolderImportPolicy.SELECTED_FOLDERS,
      listedMessages: inbox.filter((message) =>
        message.labelIds?.some((labelId) =>
          SELECTED_LABEL_IDS.includes(labelId),
        ),
      ),
    });

    subjectsAfterAllFoldersFullSync = await runFullSync({
      messageFolderImportPolicy: MessageFolderImportPolicy.ALL_FOLDERS,
      listedMessages: inbox,
    });
  }, 180000);

  afterAll(async () => {
    await channel?.cleanup().catch(() => undefined);
  });

  it('imports every message on the first sync', () => {
    expect(subjectsAfterFirstSync).toEqual([...allSubjects].sort());
  });

  it('keeps archived messages on a SELECTED_FOLDERS full sync', () => {
    expect(subjectsAfterSelectedFoldersFullSync).toContain(
      getGmailMessageSubject(archivedMessage),
    );
    expect(subjectsAfterSelectedFoldersFullSync).toContain(
      getGmailMessageSubject(keptMessage),
    );
  });

  it('deletes only messages gone from the mailbox on an ALL_FOLDERS full sync', () => {
    expect(subjectsAfterAllFoldersFullSync).toEqual(
      [keptMessage, archivedMessage].map(getGmailMessageSubject).sort(),
    );
  });
});
