import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as LogicFunctionRuntime from 'twenty-sdk/logic-function';

const mocks = vi.hoisted(() => ({
  listConnections: vi.fn(),
  listMessageChannels: vi.fn(),
  startChat: vi.fn(),
  getUserProfile: vi.fn(),
  downloadSendMessageAttachmentOrThrow: vi.fn(),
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
  UnipileUsers: class {
    getUserProfile = mocks.getUserProfile;
  },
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

const { telegramSendMessageActionHandler } =
  await import('src/logic-functions/telegram-send-message-action');
const { telegramCreateGroupActionHandler } =
  await import('src/logic-functions/telegram-create-group-action');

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
const USER_ID_BY_USERNAME: Record<string, string> = {
  daphne_muller: '5012345678',
  sam_okafor: '6023456789',
};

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
  mocks.getUserProfile.mockImplementation(
    async ({ path }: { path: { user_id: string } }) => ({
      data: {
        id: USER_ID_BY_USERNAME[path.user_id],
        display_name: path.user_id,
        public_identifier: path.user_id,
      },
    }),
  );
});

describe('Send Message', () => {
  const INPUT = {
    connectedAccountId: CONNECTION.id,
    recipient: '@daphne_muller',
    messageText: 'Hello Daphné',
  };

  it('sends to the Telegram user behind the username from the selected account', async () => {
    await expect(
      telegramSendMessageActionHandler(INPUT, CONTEXT),
    ).resolves.toEqual({ chatId: 'chat-1', messageId: 'message-1' });

    expect(mocks.startChat).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        path: { account_id: 'acc_ada' },
        body: {
          text: 'Hello Daphné',
          users_ids: '5012345678',
        },
      }),
    );
    expect(mocks.getUserProfile).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        path: { account_id: 'acc_ada', user_id: 'daphne_muller' },
      }),
    );
  });

  it('sends to a numeric user id without looking it up', async () => {
    await telegramSendMessageActionHandler(
      { ...INPUT, recipient: '5012345678' },
      CONTEXT,
    );

    expect(mocks.startChat.mock.calls[0][0].body.users_ids).toBe('5012345678');
    expect(mocks.getUserProfile).not.toHaveBeenCalled();
  });

  it.each([undefined, '', 'Daphné', 'abc', '@1abc'])(
    'rejects a recipient that is not a Telegram username or user id (%j)',
    async (recipient) => {
      await expect(
        telegramSendMessageActionHandler({ ...INPUT, recipient }, CONTEXT),
      ).rejects.toThrow('is not a Telegram username or user id');
      expect(mocks.startChat).not.toHaveBeenCalled();
    },
  );

  it.each([undefined, '', '   '])(
    'rejects an empty message (%j)',
    async (messageText) => {
      await expect(
        telegramSendMessageActionHandler({ ...INPUT, messageText }, CONTEXT),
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

    await telegramSendMessageActionHandler(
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
    expect(formData.get('users_ids')).toBe('5012345678');
    expect(deck.name).toBe('deck.pdf');
  });

  it('sends a JSON body when there are no attachments', async () => {
    await telegramSendMessageActionHandler(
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
        telegramSendMessageActionHandler({ ...INPUT, attachments }, CONTEXT),
      ).rejects.toThrow('attachments must be a list of files.');
      expect(mocks.listConnections).not.toHaveBeenCalled();
    },
  );

  it('falls back to the member own account without an account ID', async () => {
    await telegramSendMessageActionHandler(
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
      telegramSendMessageActionHandler(
        { ...INPUT, connectedAccountId: undefined },
        CONTEXT,
      ),
    ).rejects.toThrow('No Telegram account is available to this run.');
    expect(mocks.startChat).not.toHaveBeenCalled();
  });

  it('refuses an account the run cannot use', async () => {
    await expect(
      telegramSendMessageActionHandler(
        { ...INPUT, connectedAccountId: OTHER_CONNECTION.id },
        CONTEXT,
      ),
    ).rejects.toThrow('This Telegram account is unavailable to this run.');
    expect(mocks.startChat).not.toHaveBeenCalled();
  });
});

describe('Create Group', () => {
  const INPUT = {
    connectedAccountId: CONNECTION.id,
    groupName: '  Acme onboarding ',
    members: '@daphne_muller, 7034567890;https://t.me/Daphne_Muller',
    messageText: 'Welcome!',
  };

  it('creates the group with each distinct member and the first message', async () => {
    await expect(
      telegramCreateGroupActionHandler(INPUT, CONTEXT),
    ).resolves.toEqual({ chatId: 'chat-1', messageId: 'message-1' });

    expect(mocks.startChat).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        path: { account_id: 'acc_ada' },
        body: {
          text: 'Welcome!',
          name: 'Acme onboarding',
          users_ids: ['5012345678', '7034567890'],
        },
      }),
    );
  });

  it('accepts the members as a list and creates the group without a message', async () => {
    mocks.startChat.mockResolvedValue({
      data: { chat_id: 'chat-1', message_id: null },
    });

    await expect(
      telegramCreateGroupActionHandler(
        {
          ...INPUT,
          members: ['@sam_okafor'],
          messageText: undefined,
        },
        CONTEXT,
      ),
    ).resolves.toEqual({ chatId: 'chat-1', messageId: null });

    expect(mocks.startChat.mock.calls[0][0].body).toEqual({
      text: '',
      name: 'Acme onboarding',
      users_ids: ['6023456789'],
    });
  });

  it('rejects a group without a name', async () => {
    await expect(
      telegramCreateGroupActionHandler({ ...INPUT, groupName: ' ' }, CONTEXT),
    ).rejects.toThrow('groupName is required.');
  });

  it('rejects a first message that is not text', async () => {
    await expect(
      telegramCreateGroupActionHandler({ ...INPUT, messageText: 42 }, CONTEXT),
    ).rejects.toThrow('messageText must be text.');
    expect(mocks.startChat).not.toHaveBeenCalled();
  });

  it.each([undefined, '', ' , '])(
    'rejects a group without members (%j)',
    async (members) => {
      await expect(
        telegramCreateGroupActionHandler({ ...INPUT, members }, CONTEXT),
      ).rejects.toThrow('needs at least one Telegram username or user id');
      expect(mocks.startChat).not.toHaveBeenCalled();
    },
  );

  it('rejects the whole group when one member is not a Telegram username or user id', async () => {
    await expect(
      telegramCreateGroupActionHandler(
        { ...INPUT, members: '@daphne_muller, Daphné' },
        CONTEXT,
      ),
    ).rejects.toThrow('"Daphné" is not a Telegram username or user id');
    expect(mocks.startChat).not.toHaveBeenCalled();
  });
});
