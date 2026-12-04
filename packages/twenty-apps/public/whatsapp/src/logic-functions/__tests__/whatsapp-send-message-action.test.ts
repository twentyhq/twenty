import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  listConnections: vi.fn(),
  sendWhatsappMessageToPhone: vi.fn(),
}));

vi.mock('twenty-sdk/define', () => ({
  defineLogicFunction: (config: unknown) => config,
}));

vi.mock('twenty-sdk/logic-function', () => ({
  jsonSchemaToInputSchema: (schema: unknown) => schema,
  listConnections: mocks.listConnections,
}));

vi.mock(
  'src/logic-functions/utils/send-whatsapp-message-to-phone.util',
  () => ({
    sendWhatsappMessageToPhone: mocks.sendWhatsappMessageToPhone,
  }),
);

const { whatsappSendMessageActionHandler } =
  await import('src/logic-functions/whatsapp-send-message-action');

const INPUT = { recipientPhoneNumber: '+33612345678', messageText: 'Hello' };

const ADA_CONTEXT = { userWorkspaceId: 'ada-user-workspace-id' };

const GRACE_PERSONAL_CONNECTION = {
  id: 'connection-grace',
  name: 'Grace Personal',
  handle: '+33633333333',
  externalAccountId: 'acc_grace',
  scope: 'USER',
  userWorkspaceId: 'grace-user-workspace-id',
};

const SALES_WORKSPACE_CONNECTION = {
  id: 'connection-sales',
  name: 'Sales Team',
  handle: '+33644444444',
  externalAccountId: 'acc_sales',
  scope: 'WORKSPACE',
  userWorkspaceId: 'grace-user-workspace-id',
};

const ADA_CONNECTION = {
  id: 'connection-ada',
  name: 'Ada Lovelace',
  handle: '+33611111111',
  externalAccountId: 'acc_ada',
  scope: 'USER',
  userWorkspaceId: 'ada-user-workspace-id',
};

const ALAN_CONNECTION = {
  id: 'connection-alan',
  name: 'Alan Turing',
  handle: '+33622222222',
  externalAccountId: 'acc_alan',
  scope: 'USER',
  userWorkspaceId: 'ada-user-workspace-id',
};

describe('whatsappSendMessageActionHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listConnections.mockResolvedValue([ADA_CONNECTION]);
    mocks.sendWhatsappMessageToPhone.mockResolvedValue({
      chatId: 'chat-1',
      messageId: 'message-1',
    });
  });

  it('sends the message to the phone number from the only connected account', async () => {
    const result = await whatsappSendMessageActionHandler(
      {
        recipientPhoneNumber: '+33 6 12 34 56 78',
        messageText: 'Hello Grace',
      },
      ADA_CONTEXT,
    );

    expect(result).toEqual({
      success: true,
      chatId: 'chat-1',
      messageId: 'message-1',
    });
    expect(mocks.sendWhatsappMessageToPhone).toHaveBeenCalledExactlyOnceWith({
      connectedAccountId: 'connection-ada',
      unipileAccountId: 'acc_ada',
      phoneHandle: '+33612345678',
      text: 'Hello Grace',
    });
  });

  it('sends from the account whose phone number is the sender', async () => {
    mocks.listConnections.mockResolvedValue([ADA_CONNECTION, ALAN_CONNECTION]);

    await whatsappSendMessageActionHandler(
      {
        sender: '+33 6 22 22 22 22',
        recipientPhoneNumber: '+33612345678',
        messageText: 'Hello Grace',
      },
      ADA_CONTEXT,
    );

    expect(mocks.sendWhatsappMessageToPhone).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ unipileAccountId: 'acc_alan' }),
    );
  });

  it('asks for a sender when several accounts are connected', async () => {
    mocks.listConnections.mockResolvedValue([ADA_CONNECTION, ALAN_CONNECTION]);

    const result = await whatsappSendMessageActionHandler(
      {
        recipientPhoneNumber: '+33612345678',
        messageText: 'Hello Grace',
      },
      ADA_CONTEXT,
    );

    expect(result).toEqual({
      success: false,
      error:
        'Several WhatsApp accounts are available, set the sender to one of: Ada Lovelace, Alan Turing.',
    });
    expect(mocks.sendWhatsappMessageToPhone).not.toHaveBeenCalled();
  });

  it('rejects inputs that are not text instead of throwing', async () => {
    const result = await whatsappSendMessageActionHandler(
      {
        recipientPhoneNumber: 33612345678,
        messageText: { text: 'Hello' },
        sender: ['+33600000000'],
      } as unknown as typeof INPUT,
      ADA_CONTEXT,
    );

    expect(result).toEqual({
      success: false,
      error: 'messageText is required.',
    });
    expect(mocks.sendWhatsappMessageToPhone).not.toHaveBeenCalled();
  });

  it('rejects a recipient that is not a phone number', async () => {
    const result = await whatsappSendMessageActionHandler(
      {
        recipientPhoneNumber: 'grace@example.com',
        messageText: 'Hello',
      },
      ADA_CONTEXT,
    );

    expect(result.success).toBe(false);
    expect(mocks.listConnections).not.toHaveBeenCalled();
  });

  it('reports a Unipile failure instead of throwing', async () => {
    mocks.sendWhatsappMessageToPhone.mockRejectedValue(
      new Error('Unipile start chat failed (422): recipient unreachable'),
    );

    const result = await whatsappSendMessageActionHandler(
      {
        recipientPhoneNumber: '+33612345678',
        messageText: 'Hello Grace',
      },
      ADA_CONTEXT,
    );

    expect(result).toEqual({
      success: false,
      error: 'Unipile start chat failed (422): recipient unreachable',
    });
  });

  it("never sends from another member's personal account", async () => {
    mocks.listConnections.mockResolvedValue([
      ADA_CONNECTION,
      GRACE_PERSONAL_CONNECTION,
    ]);

    const result = await whatsappSendMessageActionHandler(
      { ...INPUT, sender: '+33 6 33 33 33 33' },
      ADA_CONTEXT,
    );

    expect(result).toEqual({
      success: false,
      error:
        'No WhatsApp account you can send from matches "+33 6 33 33 33 33". Available accounts: Ada Lovelace.',
    });
    expect(mocks.sendWhatsappMessageToPhone).not.toHaveBeenCalled();
  });

  it('only sends from workspace-wide accounts when the run has no member', async () => {
    mocks.listConnections.mockResolvedValue([
      GRACE_PERSONAL_CONNECTION,
      SALES_WORKSPACE_CONNECTION,
    ]);

    const result = await whatsappSendMessageActionHandler(INPUT, {
      userWorkspaceId: null,
    });

    expect(result.success).toBe(true);
    expect(mocks.sendWhatsappMessageToPhone).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ unipileAccountId: 'acc_sales' }),
    );
  });

  it('refuses personal accounts when the run has no member', async () => {
    mocks.listConnections.mockResolvedValue([GRACE_PERSONAL_CONNECTION]);

    const result = await whatsappSendMessageActionHandler(INPUT, {
      userWorkspaceId: null,
    });

    expect(result.success).toBe(false);
    expect(mocks.sendWhatsappMessageToPhone).not.toHaveBeenCalled();
  });
});
