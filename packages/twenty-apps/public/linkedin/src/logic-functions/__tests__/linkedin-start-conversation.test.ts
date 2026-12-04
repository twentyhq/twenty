import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type StartAppConversationPayload } from 'twenty-sdk/logic-function';

const mocks = vi.hoisted(() => ({
  getConnection: vi.fn(),
  consumeLinkedinProfileLookupOrThrow: vi.fn(),
  findPersonLinkedinUrl: vi.fn(),
  getUnipileUser: vi.fn(),
  findUnipileUserChatId: vi.fn(),
  sendUnipileChatMessage: vi.fn(),
  startUnipileChat: vi.fn(),
  selectLinkedinChat: vi.fn(),
  getLinkedinSettings: vi.fn(),
  restartLinkedinHistoryImport: vi.fn(),
  assertLinkedinChatCanBeSelectedOrThrow: vi.fn(),
}));

vi.mock('twenty-sdk/logic-function', () => ({
  getConnection: mocks.getConnection,
}));

vi.mock(
  'src/logic-functions/utils/consume-linkedin-profile-lookup-or-throw.util',
  () => ({
    consumeLinkedinProfileLookupOrThrow:
      mocks.consumeLinkedinProfileLookupOrThrow,
  }),
);

vi.mock('src/logic-functions/utils/find-person-linkedin-url.util', () => ({
  findPersonLinkedinUrl: mocks.findPersonLinkedinUrl,
}));

vi.mock('src/logic-functions/utils/get-linkedin-settings.util', () => ({
  getLinkedinSettings: mocks.getLinkedinSettings,
}));

vi.mock(
  'src/logic-functions/utils/restart-linkedin-history-import.util',
  () => ({
    restartLinkedinHistoryImport: mocks.restartLinkedinHistoryImport,
  }),
);

vi.mock('src/logic-functions/utils/select-linkedin-chat.util', () => ({
  selectLinkedinChat: mocks.selectLinkedinChat,
}));

vi.mock(
  'src/logic-functions/utils/assert-linkedin-chat-can-be-selected-or-throw.util',
  () => ({
    assertLinkedinChatCanBeSelectedOrThrow:
      mocks.assertLinkedinChatCanBeSelectedOrThrow,
  }),
);

vi.mock('src/unipile/utils/get-unipile-user.util', () => ({
  getUnipileUser: mocks.getUnipileUser,
}));

vi.mock('src/unipile/utils/find-unipile-user-chat-id.util', () => ({
  findUnipileUserChatId: mocks.findUnipileUserChatId,
}));

vi.mock('src/unipile/utils/send-unipile-chat-message.util', () => ({
  sendUnipileChatMessage: mocks.sendUnipileChatMessage,
}));

vi.mock('src/unipile/utils/start-unipile-chat.util', () => ({
  startUnipileChat: mocks.startUnipileChat,
}));

const { linkedinStartConversationHandler } =
  await import('src/logic-functions/linkedin-start-conversation');

const PERSON_ID = '0b9f8a3e-6c1d-4f2a-9e7b-5d4c3b2a1f0e';

const PAYLOAD: StartAppConversationPayload = {
  messagingProviderName: 'linkedin-messaging',
  connectedAccountId: 'connected-account-id',
  messageChannelId: 'channel-id',
  text: 'Hello Grace',
  idempotencyKey: '3f1c2a4e-5b6d-4e7f-8a9b-0c1d2e3f4a5b',
  recipients: [
    { personId: PERSON_ID, displayName: 'Grace Hopper', handle: null },
  ],
};

describe('linkedinStartConversationHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getConnection.mockResolvedValue({ externalAccountId: 'acc_1' });
    mocks.findPersonLinkedinUrl.mockResolvedValue(
      'https://www.linkedin.com/in/Grace-Hopper/',
    );
    mocks.getUnipileUser.mockResolvedValue({
      id: 'ACoAAGrace',
      display_name: 'Grace Hopper',
      public_identifier: 'grace-hopper',
    });
    mocks.findUnipileUserChatId.mockResolvedValue(null);
    mocks.startUnipileChat.mockResolvedValue({
      chatId: 'chat-1',
      messageId: 'message-1',
    });
    mocks.selectLinkedinChat.mockResolvedValue(true);
  });

  it('starts a chat with the LinkedIn profile of the person and selects it', async () => {
    await expect(linkedinStartConversationHandler(PAYLOAD)).resolves.toEqual({
      externalId: 'message-1',
      threadExternalId: 'chat-1',
      recipients: [
        {
          personId: PERSON_ID,
          handle: 'https://www.linkedin.com/in/grace-hopper',
        },
      ],
    });

    expect(mocks.findPersonLinkedinUrl).toHaveBeenCalledExactlyOnceWith(
      PERSON_ID,
    );
    expect(mocks.getUnipileUser).toHaveBeenCalledExactlyOnceWith({
      accountId: 'acc_1',
      userId: 'Grace-Hopper',
    });
    expect(mocks.startUnipileChat).toHaveBeenCalledExactlyOnceWith({
      accountId: 'acc_1',
      userId: 'ACoAAGrace',
      text: 'Hello Grace',
    });
    expect(mocks.sendUnipileChatMessage).not.toHaveBeenCalled();
    expect(
      mocks.assertLinkedinChatCanBeSelectedOrThrow,
    ).toHaveBeenCalledExactlyOnceWith({
      connectedAccountId: 'connected-account-id',
      existingChatId: null,
    });
    expect(mocks.selectLinkedinChat).toHaveBeenCalledExactlyOnceWith({
      connectedAccountId: 'connected-account-id',
      chat: { id: 'chat-1', name: 'Grace Hopper' },
    });
  });

  it('looks the person up by the handle Twenty already knows', async () => {
    await linkedinStartConversationHandler({
      ...PAYLOAD,
      recipients: [
        {
          ...PAYLOAD.recipients[0],
          handle: 'https://www.linkedin.com/in/ACoAAGrace',
        },
      ],
    });

    expect(mocks.findPersonLinkedinUrl).not.toHaveBeenCalled();
    expect(mocks.getUnipileUser).toHaveBeenCalledExactlyOnceWith({
      accountId: 'acc_1',
      userId: 'ACoAAGrace',
    });
  });

  it('sends the message in the existing chat with the person', async () => {
    mocks.findUnipileUserChatId.mockResolvedValue('chat-0');
    mocks.sendUnipileChatMessage.mockResolvedValue('message-0');

    await expect(
      linkedinStartConversationHandler(PAYLOAD),
    ).resolves.toMatchObject({
      externalId: 'message-0',
      threadExternalId: 'chat-0',
    });

    expect(mocks.sendUnipileChatMessage).toHaveBeenCalledExactlyOnceWith({
      accountId: 'acc_1',
      chatId: 'chat-0',
      text: 'Hello Grace',
      attachments: [],
    });
    expect(mocks.startUnipileChat).not.toHaveBeenCalled();
  });

  it('imports the history of an existing chat it adds to the selection', async () => {
    const settings = { importPolicy: 'SELECTED', selectedChats: [] };

    mocks.findUnipileUserChatId.mockResolvedValue('chat-0');
    mocks.sendUnipileChatMessage.mockResolvedValue('message-0');
    mocks.getLinkedinSettings.mockResolvedValue(settings);

    await linkedinStartConversationHandler(PAYLOAD);

    expect(mocks.restartLinkedinHistoryImport).toHaveBeenCalledExactlyOnceWith({
      connectedAccountId: 'connected-account-id',
      settings,
      delayMs: 15000,
    });
  });

  it('leaves the history import alone for a new or already selected chat', async () => {
    await linkedinStartConversationHandler(PAYLOAD);

    mocks.findUnipileUserChatId.mockResolvedValue('chat-0');
    mocks.sendUnipileChatMessage.mockResolvedValue('message-0');
    mocks.selectLinkedinChat.mockResolvedValue(false);

    await linkedinStartConversationHandler(PAYLOAD);

    expect(mocks.restartLinkedinHistoryImport).not.toHaveBeenCalled();
  });

  it('does not fail the sent message when the history import cannot restart', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    mocks.findUnipileUserChatId.mockResolvedValue('chat-0');
    mocks.sendUnipileChatMessage.mockResolvedValue('message-0');
    mocks.restartLinkedinHistoryImport.mockRejectedValue(
      new Error('kv unavailable'),
    );

    await expect(
      linkedinStartConversationHandler(PAYLOAD),
    ).resolves.toMatchObject({ externalId: 'message-0' });
  });

  it('sends nothing when the chat could not be selected for import', async () => {
    mocks.assertLinkedinChatCanBeSelectedOrThrow.mockRejectedValue(
      new Error('LinkedIn only imports your 200 selected conversations'),
    );

    await expect(linkedinStartConversationHandler(PAYLOAD)).rejects.toThrow(
      'LinkedIn only imports your 200 selected conversations',
    );
    expect(mocks.startUnipileChat).not.toHaveBeenCalled();
    expect(mocks.sendUnipileChatMessage).not.toHaveBeenCalled();
  });

  it('refuses a person without a LinkedIn profile URL', async () => {
    mocks.findPersonLinkedinUrl.mockResolvedValue(null);

    await expect(linkedinStartConversationHandler(PAYLOAD)).rejects.toThrow(
      `Person ${PERSON_ID} has no LinkedIn profile URL to start a conversation with`,
    );
    expect(mocks.consumeLinkedinProfileLookupOrThrow).not.toHaveBeenCalled();
    expect(mocks.startUnipileChat).not.toHaveBeenCalled();
  });

  it('sends nothing once the daily profile lookups are used', async () => {
    mocks.consumeLinkedinProfileLookupOrThrow.mockRejectedValue(
      new Error(
        'LinkedIn account acc_1 used its 90 profile lookups of the day',
      ),
    );

    await expect(linkedinStartConversationHandler(PAYLOAD)).rejects.toThrow(
      'LinkedIn account acc_1 used its 90 profile lookups of the day',
    );
    expect(mocks.getUnipileUser).not.toHaveBeenCalled();
    expect(mocks.startUnipileChat).not.toHaveBeenCalled();
  });

  it('refuses to start a conversation through a connection without a Unipile account', async () => {
    mocks.getConnection.mockResolvedValue({ externalAccountId: null });

    await expect(linkedinStartConversationHandler(PAYLOAD)).rejects.toThrow(
      'LinkedIn connection connected-account-id has no Unipile account',
    );
    expect(mocks.startUnipileChat).not.toHaveBeenCalled();
  });
});
