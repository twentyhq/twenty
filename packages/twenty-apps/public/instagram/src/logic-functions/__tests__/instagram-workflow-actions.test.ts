import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as LogicFunctionRuntime from 'twenty-sdk/logic-function';

const mocks = vi.hoisted(() => ({
  listConnections: vi.fn(),
  listMessageChannels: vi.fn(),
  startChat: vi.fn(),
  downloadSendMessageAttachmentOrThrow: vi.fn(),
  getUnipileUser: vi.fn(),
}));

vi.mock('twenty-sdk/logic-function', async (importOriginal) => ({
  ...(await importOriginal<typeof LogicFunctionRuntime>()),
  listConnections: mocks.listConnections,
  listMessageChannels: mocks.listMessageChannels,
}));

vi.mock('@unipile/sdk', () => ({
  UnipileMessaging: class {
    startChat = mocks.startChat;
  },
}));

vi.mock('src/unipile/utils/get-unipile-user.util', () => ({
  getUnipileUser: mocks.getUnipileUser,
}));

vi.mock('src/unipile/utils/get-unipile-request-options.util', () => ({
  getUnipileRequestOptions: () => ({ auth: 'key', throwOnError: true }),
}));

vi.mock(
  'src/logic-functions/utils/download-send-message-attachment.util',
  () => ({
    downloadSendMessageAttachmentOrThrow:
      mocks.downloadSendMessageAttachmentOrThrow,
  }),
);

const { instagramSendMessageActionHandler } =
  await import('src/logic-functions/instagram-send-message-action');

const CONNECTION = {
  id: 'connection-ada',
  name: 'Ada Lovelace',
  externalAccountId: 'acc_ada',
  scope: 'USER',
  userWorkspaceId: 'ada-user-workspace-id',
};
const OTHER_CONNECTION = {
  ...CONNECTION,
  id: 'connection-grace',
  externalAccountId: 'acc_grace',
  userWorkspaceId: 'grace-user-workspace-id',
};
const CONTEXT = { userWorkspaceId: CONNECTION.userWorkspaceId };

beforeEach(() => {
  vi.resetAllMocks();
  mocks.listConnections.mockResolvedValue([OTHER_CONNECTION, CONNECTION]);
  mocks.listMessageChannels.mockResolvedValue(
    [CONNECTION, OTHER_CONNECTION].map(({ id }) => ({
      connectedAccountId: id,
      isSyncEnabled: true,
    })),
  );
  mocks.startChat.mockResolvedValue({
    data: { chat_id: 'chat-1', message_id: 'message-1' },
  });
  mocks.getUnipileUser.mockResolvedValue({
    id: '17841400000000002',
    display_name: 'Daphné Müller',
    public_identifier: 'daphne.muller',
  });
});

describe('Send Message', () => {
  const INPUT = {
    connectedAccountId: CONNECTION.id,
    recipientUsername: '@Daphne.Muller',
    messageText: 'Hello Daphné',
  };

  it('sends to the Instagram user of the username from the selected account', async () => {
    await expect(
      instagramSendMessageActionHandler(INPUT, CONTEXT),
    ).resolves.toEqual({ chatId: 'chat-1', messageId: 'message-1' });

    expect(mocks.getUnipileUser).toHaveBeenCalledExactlyOnceWith({
      accountId: 'acc_ada',
      userId: 'daphne.muller',
      deadlineAtMs: expect.any(Number),
    });

    expect(mocks.startChat).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        path: { account_id: 'acc_ada' },
        body: {
          text: 'Hello Daphné',
          users_ids: '17841400000000002',
        },
      }),
    );
  });

  it.each([undefined, '', 'Daphné Müller', 'https://example.com/daphne'])(
    'rejects a recipient that is not an Instagram username (%j)',
    async (recipientUsername) => {
      await expect(
        instagramSendMessageActionHandler(
          { ...INPUT, recipientUsername },
          CONTEXT,
        ),
      ).rejects.toThrow('is not an Instagram username');
      expect(mocks.startChat).not.toHaveBeenCalled();
    },
  );

  it.each([undefined, '', '   '])(
    'rejects an empty message (%j)',
    async (messageText) => {
      await expect(
        instagramSendMessageActionHandler({ ...INPUT, messageText }, CONTEXT),
      ).rejects.toThrow('messageText is required.');
      expect(mocks.startChat).not.toHaveBeenCalled();
    },
  );

  it('sends the attachments in a multipart form', async () => {
    const attachment = {
      filename: 'deck.pdf',
      contentType: 'application/pdf',
      size: 1024,
      downloadUrl:
        'https://twenty.example/file/email-attachment/file-1?token=t',
    };

    mocks.downloadSendMessageAttachmentOrThrow.mockResolvedValue({
      content: Buffer.from('report'),
      contentType: 'application/pdf',
      filename: 'deck.pdf',
    });

    await instagramSendMessageActionHandler(
      { ...INPUT, messageText: '', attachments: [attachment] },
      CONTEXT,
    );

    expect(
      mocks.downloadSendMessageAttachmentOrThrow,
    ).toHaveBeenCalledExactlyOnceWith({
      attachment,
      maxSizeBytes: 25 * 1024 * 1024,
      deadlineAtMs: expect.any(Number),
    });

    const [{ bodySerializer, headers }] = mocks.startChat.mock.calls[0];
    const formData: FormData = bodySerializer();
    const deck = formData.get('attachments[0]');

    if (!(deck instanceof File)) {
      throw new Error('Attachment was not sent as a file');
    }

    expect(headers).toEqual({ 'Content-Type': null });
    expect([...formData.keys()]).toEqual([
      'text',
      'users_ids',
      'attachments[0]',
    ]);
    expect(formData.get('text')).toBe('');
    expect(formData.get('users_ids')).toBe('17841400000000002');
    expect(deck.name).toBe('deck.pdf');
  });

  it('sends a JSON body when there are no attachments', async () => {
    await instagramSendMessageActionHandler(
      { ...INPUT, attachments: [] },
      CONTEXT,
    );

    expect(mocks.startChat.mock.calls[0][0]).not.toHaveProperty(
      'bodySerializer',
    );
    expect(mocks.downloadSendMessageAttachmentOrThrow).not.toHaveBeenCalled();
  });

  it.each([null, 'deck.pdf', [{ filename: 'deck.pdf' }]])(
    'rejects attachments that are not files (%j)',
    async (attachments) => {
      await expect(
        instagramSendMessageActionHandler({ ...INPUT, attachments }, CONTEXT),
      ).rejects.toThrow('attachments must be a list of files.');
      expect(mocks.listConnections).not.toHaveBeenCalled();
    },
  );

  it('falls back to the member own account without an account ID', async () => {
    await instagramSendMessageActionHandler(
      { ...INPUT, connectedAccountId: undefined },
      CONTEXT,
    );

    expect(mocks.startChat).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ path: { account_id: 'acc_ada' } }),
    );
  });

  it('rejects a missing account ID when the member has no account', async () => {
    mocks.listConnections.mockResolvedValue([OTHER_CONNECTION]);

    await expect(
      instagramSendMessageActionHandler(
        { ...INPUT, connectedAccountId: undefined },
        CONTEXT,
      ),
    ).rejects.toThrow('No Instagram account is available to this run.');
    expect(mocks.startChat).not.toHaveBeenCalled();
  });

  it('refuses an account the run cannot use', async () => {
    await expect(
      instagramSendMessageActionHandler(
        { ...INPUT, connectedAccountId: OTHER_CONNECTION.id },
        CONTEXT,
      ),
    ).rejects.toThrow('This Instagram account is unavailable to this run.');
    expect(mocks.startChat).not.toHaveBeenCalled();
  });
});
