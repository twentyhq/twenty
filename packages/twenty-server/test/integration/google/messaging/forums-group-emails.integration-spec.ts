import {
  ConnectedAccountProvider,
  MessageFolderImportPolicy,
} from 'twenty-shared/types';

import { getGmailMessageSubject } from 'test/integration/google/mocks/gmail-message-subject.util';
import { gmailMessage } from 'test/integration/google/mocks/gmail-message.util';
import { setupGoogleMock } from 'test/integration/google/mocks/setup-google-mock.util';
import { connectMessagingAccount } from 'test/integration/utils/connect-messaging-account.util';
import { findImportedMessageSubjects } from 'test/integration/utils/find-imported-records.util';
import { updateMessageChannel } from 'test/integration/utils/query-messaging.util';
import { runMessageChannelSync } from 'test/integration/utils/run-message-channel-sync.util';

const HANDLE = 'gmail-forums-group-emails@apple.dev';
const ALL_FOLDERS_HANDLE = 'gmail-forums-group-emails-all-folders@apple.dev';

const googleGroupMessage = () =>
  gmailMessage({
    from: 'reporter@example.com',
    to: 'security@apple.dev',
    labelIds: ['INBOX', 'CATEGORY_FORUMS'],
    extraHeaders: [{ name: 'List-Id', value: '<security.apple.dev>' }],
  });

describe('Gmail Forums mail and group emails (integration)', () => {
  const groupMessage = googleGroupMessage();
  const promotionMessage = gmailMessage({
    labelIds: ['INBOX', 'CATEGORY_PROMOTIONS'],
  });
  const plainMessage = gmailMessage();
  const inbox = [groupMessage, promotionMessage, plainMessage];
  const initialSubjects = inbox.map(getGmailMessageSubject);

  const gmail = setupGoogleMock({ handle: HANDLE, inbox });

  let channel: Awaited<ReturnType<typeof connectMessagingAccount>>;

  beforeAll(async () => {
    channel = await connectMessagingAccount({
      provider: ConnectedAccountProvider.GOOGLE,
      handle: HANDLE,
    });

    await updateMessageChannel(channel.channelId, {
      messageFolderImportPolicy: MessageFolderImportPolicy.SELECTED_FOLDERS,
    });
  }, 60000);

  afterAll(async () => {
    await channel?.cleanup().catch(() => undefined);
  });

  it('leaves Forums and Promotions mail out while group emails are excluded', async () => {
    await runMessageChannelSync(channel.channelId);

    expect(await findImportedMessageSubjects(initialSubjects)).toEqual([
      getGmailMessageSubject(plainMessage),
    ]);
  }, 60000);

  it('backfills Forums mail but not Promotions once group emails are included', async () => {
    await updateMessageChannel(channel.channelId, {
      excludeGroupEmails: false,
    });

    await runMessageChannelSync(channel.channelId);

    expect(await findImportedMessageSubjects(initialSubjects)).toEqual(
      [groupMessage, plainMessage].map(getGmailMessageSubject).sort(),
    );
  }, 60000);

  it('imports Forums mail arriving through the incremental sync', async () => {
    const initialMessages = [...inbox];
    const newGroupMessage = googleGroupMessage();

    inbox.push(newGroupMessage);

    gmail.serveMessageList(initialMessages);
    gmail.serveHistory([newGroupMessage]);

    await runMessageChannelSync(channel.channelId);

    const newSubject = getGmailMessageSubject(newGroupMessage);

    expect(await findImportedMessageSubjects([newSubject])).toEqual([
      newSubject,
    ]);
  }, 60000);

  it('imports a report to our own security@ group that Google Groups re-sends from the account domain', async () => {
    const listedMessages = [...inbox];
    const securityReport = gmailMessage({
      from: `"'Reporter' via Security" <security@apple.dev>`,
      to: 'security@apple.dev',
      labelIds: ['INBOX', 'CATEGORY_FORUMS'],
      extraHeaders: [
        { name: 'Reply-To', value: 'reporter@example.com' },
        { name: 'List-Id', value: 'Security <security.apple.dev>' },
        { name: 'Precedence', value: 'list' },
      ],
    });

    inbox.push(securityReport);

    gmail.serveMessageList(listedMessages);
    gmail.serveHistory([securityReport]);

    await runMessageChannelSync(channel.channelId);

    const reportSubject = getGmailMessageSubject(securityReport);

    expect(await findImportedMessageSubjects([reportSubject])).toEqual([
      reportSubject,
    ]);
  }, 60000);

  it('deletes the imported Forums mail once group emails are excluded again', async () => {
    const mailboxSubjects = inbox.map(getGmailMessageSubject);

    gmail.serveMessageList([...inbox]);

    await updateMessageChannel(channel.channelId, {
      excludeGroupEmails: true,
    });

    await runMessageChannelSync(channel.channelId);

    expect(await findImportedMessageSubjects(mailboxSubjects)).toEqual([
      getGmailMessageSubject(plainMessage),
    ]);
  }, 60000);
});

describe('Gmail Forums mail and group emails on all folders (integration)', () => {
  const groupMessage = googleGroupMessage();
  const plainMessage = gmailMessage();
  const inbox = [groupMessage, plainMessage];
  const subjects = inbox.map(getGmailMessageSubject);

  setupGoogleMock({ handle: ALL_FOLDERS_HANDLE, inbox });

  let channel: Awaited<ReturnType<typeof connectMessagingAccount>>;

  beforeAll(async () => {
    channel = await connectMessagingAccount({
      provider: ConnectedAccountProvider.GOOGLE,
      handle: ALL_FOLDERS_HANDLE,
    });

    await updateMessageChannel(channel.channelId, {
      excludeGroupEmails: false,
    });

    await runMessageChannelSync(channel.channelId);
  }, 60000);

  afterAll(async () => {
    await channel?.cleanup().catch(() => undefined);
  });

  it('deletes the imported Forums mail once group emails are excluded again', async () => {
    expect(await findImportedMessageSubjects(subjects)).toEqual(
      [...subjects].sort(),
    );

    await updateMessageChannel(channel.channelId, {
      excludeGroupEmails: true,
    });

    await runMessageChannelSync(channel.channelId);

    expect(await findImportedMessageSubjects(subjects)).toEqual([
      getGmailMessageSubject(plainMessage),
    ]);
  }, 60000);
});
