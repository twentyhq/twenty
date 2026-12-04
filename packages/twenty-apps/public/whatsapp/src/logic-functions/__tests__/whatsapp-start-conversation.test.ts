import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type StartAppConversationPayload } from 'twenty-sdk/logic-function';

const mocks = vi.hoisted(() => ({
  getConnection: vi.fn(),
  findPersonWhatsappPhone: vi.fn(),
  findUnipileUserChatId: vi.fn(),
  sendUnipileChatMessage: vi.fn(),
  startUnipileChat: vi.fn(),
  selectWhatsappChat: vi.fn(),
  getWhatsappSettings: vi.fn(),
  restartWhatsappHistoryImport: vi.fn(),
  assertWhatsappChatCanBeSelectedOrThrow: vi.fn(),
}));

vi.mock('twenty-sdk/logic-function', () => ({
  getConnection: mocks.getConnection,
}));

vi.mock('src/logic-functions/utils/find-person-whatsapp-phone.util', () => ({
  findPersonWhatsappPhone: mocks.findPersonWhatsappPhone,
}));

vi.mock('src/logic-functions/utils/get-whatsapp-settings.util', () => ({
  getWhatsappSettings: mocks.getWhatsappSettings,
}));

vi.mock(
  'src/logic-functions/utils/restart-whatsapp-history-import.util',
  () => ({
    restartWhatsappHistoryImport: mocks.restartWhatsappHistoryImport,
  }),
);

vi.mock('src/logic-functions/utils/select-whatsapp-chat.util', () => ({
  selectWhatsappChat: mocks.selectWhatsappChat,
}));

vi.mock(
  'src/logic-functions/utils/assert-whatsapp-chat-can-be-selected-or-throw.util',
  () => ({
    assertWhatsappChatCanBeSelectedOrThrow:
      mocks.assertWhatsappChatCanBeSelectedOrThrow,
  }),
);

vi.mock('src/unipile/utils/find-unipile-user-chat-id.util', () => ({
  findUnipileUserChatId: mocks.findUnipileUserChatId,
}));

vi.mock('src/unipile/utils/send-unipile-chat-message.util', () => ({
  sendUnipileChatMessage: mocks.sendUnipileChatMessage,
}));

vi.mock('src/unipile/utils/start-unipile-chat.util', () => ({
  startUnipileChat: mocks.startUnipileChat,
}));

const { whatsappStartConversationHandler } =
  await import('src/logic-functions/whatsapp-start-conversation');

const PERSON_ID = '0b9f8a3e-6c1d-4f2a-9e7b-5d4c3b2a1f0e';

const PAYLOAD: StartAppConversationPayload = {
  messagingProviderName: 'whatsapp-messaging',
  connectedAccountId: 'connected-account-id',
  messageChannelId: 'channel-id',
  text: 'Hello Grace',
  idempotencyKey: '3f1c2a4e-5b6d-4e7f-8a9b-0c1d2e3f4a5b',
  recipients: [
    { personId: PERSON_ID, displayName: 'Grace Hopper', handle: null },
  ],
};

describe('whatsappStartConversationHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getConnection.mockResolvedValue({ externalAccountId: 'acc_1' });
    mocks.findPersonWhatsappPhone.mockResolvedValue('+33 6 12 34 56 78');
    mocks.findUnipileUserChatId.mockResolvedValue(null);
    mocks.startUnipileChat.mockResolvedValue({
      chatId: 'chat-1',
      messageId: 'message-1',
    });
    mocks.selectWhatsappChat.mockResolvedValue(true);
  });

  it('starts a chat with the phone number of the person and selects it', async () => {
    await expect(whatsappStartConversationHandler(PAYLOAD)).resolves.toEqual({
      externalId: 'message-1',
      threadExternalId: 'chat-1',
      recipients: [{ personId: PERSON_ID, handle: '+33612345678' }],
    });

    expect(mocks.findPersonWhatsappPhone).toHaveBeenCalledExactlyOnceWith(
      PERSON_ID,
    );
    expect(mocks.startUnipileChat).toHaveBeenCalledExactlyOnceWith({
      accountId: 'acc_1',
      userId: '33612345678@s.whatsapp.net',
      text: 'Hello Grace',
    });
    expect(mocks.sendUnipileChatMessage).not.toHaveBeenCalled();
    expect(
      mocks.assertWhatsappChatCanBeSelectedOrThrow,
    ).toHaveBeenCalledExactlyOnceWith({
      connectedAccountId: 'connected-account-id',
      existingChatId: null,
    });
    expect(mocks.selectWhatsappChat).toHaveBeenCalledExactlyOnceWith({
      connectedAccountId: 'connected-account-id',
      chat: { id: 'chat-1', name: 'Grace Hopper' },
    });
  });

  it('uses the handle Twenty already knows for the person', async () => {
    await whatsappStartConversationHandler({
      ...PAYLOAD,
      recipients: [{ ...PAYLOAD.recipients[0], handle: '+14155550123' }],
    });

    expect(mocks.findPersonWhatsappPhone).not.toHaveBeenCalled();
    expect(mocks.startUnipileChat).toHaveBeenCalledExactlyOnceWith({
      accountId: 'acc_1',
      userId: '14155550123@s.whatsapp.net',
      text: 'Hello Grace',
    });
  });

  it('sends the message in the existing chat with the person', async () => {
    mocks.findUnipileUserChatId.mockResolvedValue('chat-0');
    mocks.sendUnipileChatMessage.mockResolvedValue('message-0');

    await expect(
      whatsappStartConversationHandler(PAYLOAD),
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
    mocks.getWhatsappSettings.mockResolvedValue(settings);

    await whatsappStartConversationHandler(PAYLOAD);

    expect(mocks.restartWhatsappHistoryImport).toHaveBeenCalledExactlyOnceWith({
      connectedAccountId: 'connected-account-id',
      settings,
      delayMs: 15000,
    });
  });

  it('leaves the history import alone for a new or already selected chat', async () => {
    await whatsappStartConversationHandler(PAYLOAD);

    mocks.findUnipileUserChatId.mockResolvedValue('chat-0');
    mocks.sendUnipileChatMessage.mockResolvedValue('message-0');
    mocks.selectWhatsappChat.mockResolvedValue(false);

    await whatsappStartConversationHandler(PAYLOAD);

    expect(mocks.restartWhatsappHistoryImport).not.toHaveBeenCalled();
  });

  it('does not fail the sent message when the history import cannot restart', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    mocks.findUnipileUserChatId.mockResolvedValue('chat-0');
    mocks.sendUnipileChatMessage.mockResolvedValue('message-0');
    mocks.restartWhatsappHistoryImport.mockRejectedValue(
      new Error('kv unavailable'),
    );

    await expect(
      whatsappStartConversationHandler(PAYLOAD),
    ).resolves.toMatchObject({ externalId: 'message-0' });
  });

  it('sends nothing when the chat could not be selected for import', async () => {
    mocks.assertWhatsappChatCanBeSelectedOrThrow.mockRejectedValue(
      new Error('WhatsApp only imports your 200 selected conversations'),
    );

    await expect(whatsappStartConversationHandler(PAYLOAD)).rejects.toThrow(
      'WhatsApp only imports your 200 selected conversations',
    );
    expect(mocks.startUnipileChat).not.toHaveBeenCalled();
    expect(mocks.sendUnipileChatMessage).not.toHaveBeenCalled();
  });

  it('refuses a person without an international phone number', async () => {
    mocks.findPersonWhatsappPhone.mockResolvedValue(null);

    await expect(whatsappStartConversationHandler(PAYLOAD)).rejects.toThrow(
      `Person ${PERSON_ID} has no international phone number to start a WhatsApp conversation with`,
    );
    expect(mocks.startUnipileChat).not.toHaveBeenCalled();
  });

  it('refuses to start a conversation through a connection without a Unipile account', async () => {
    mocks.getConnection.mockResolvedValue({ externalAccountId: null });

    await expect(whatsappStartConversationHandler(PAYLOAD)).rejects.toThrow(
      'WhatsApp connection connected-account-id has no Unipile account',
    );
    expect(mocks.startUnipileChat).not.toHaveBeenCalled();
  });
});
