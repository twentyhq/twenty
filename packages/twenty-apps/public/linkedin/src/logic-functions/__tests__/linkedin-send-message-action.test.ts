import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  listConnections: vi.fn(),
  sendLinkedinMessageToProfile: vi.fn(),
}));

vi.mock('twenty-sdk/define', () => ({
  defineLogicFunction: (config: unknown) => config,
}));

vi.mock('twenty-sdk/logic-function', () => ({
  jsonSchemaToInputSchema: (schema: unknown) => schema,
  listConnections: mocks.listConnections,
}));

vi.mock(
  'src/logic-functions/utils/send-linkedin-message-to-profile.util',
  () => ({
    sendLinkedinMessageToProfile: mocks.sendLinkedinMessageToProfile,
  }),
);

const { linkedinSendMessageActionHandler } =
  await import('src/logic-functions/linkedin-send-message-action');

const INPUT = {
  recipientProfileUrl: 'grace-hopper',
  messageText: 'Hello Grace',
};

const ADA_CONTEXT = { userWorkspaceId: 'ada-user-workspace-id' };

const GRACE_PERSONAL_CONNECTION = {
  id: 'connection-grace',
  name: 'Grace Personal',
  handle: 'https://www.linkedin.com/in/grace-personal',
  externalAccountId: 'acc_grace',
  scope: 'USER',
  userWorkspaceId: 'grace-user-workspace-id',
};

const SALES_WORKSPACE_CONNECTION = {
  id: 'connection-sales',
  name: 'Sales Team',
  handle: 'https://www.linkedin.com/in/sales-team',
  externalAccountId: 'acc_sales',
  scope: 'WORKSPACE',
  userWorkspaceId: 'grace-user-workspace-id',
};

const ADA_CONNECTION = {
  id: 'connection-ada',
  name: 'Ada Lovelace',
  handle: 'https://www.linkedin.com/in/ada-lovelace',
  externalAccountId: 'acc_ada',
  scope: 'USER',
  userWorkspaceId: 'ada-user-workspace-id',
};

const ALAN_CONNECTION = {
  id: 'connection-alan',
  name: 'Alan Turing',
  handle: 'https://www.linkedin.com/in/alan-turing',
  externalAccountId: 'acc_alan',
  scope: 'USER',
  userWorkspaceId: 'ada-user-workspace-id',
};

describe('linkedinSendMessageActionHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listConnections.mockResolvedValue([ADA_CONNECTION]);
    mocks.sendLinkedinMessageToProfile.mockResolvedValue({
      chatId: 'chat-1',
      messageId: 'message-1',
      user: { id: 'ACoGRACE', display_name: 'Grace Hopper' },
    });
  });

  it('sends the message to the profile from the only connected account', async () => {
    const result = await linkedinSendMessageActionHandler(
      {
        recipientProfileUrl: 'https://www.linkedin.com/in/Grace-Hopper/',
        messageText: 'Hello Grace',
      },
      ADA_CONTEXT,
    );

    expect(result).toEqual({
      success: true,
      chatId: 'chat-1',
      messageId: 'message-1',
    });
    expect(mocks.sendLinkedinMessageToProfile).toHaveBeenCalledExactlyOnceWith({
      connectedAccountId: 'connection-ada',
      unipileAccountId: 'acc_ada',
      profileIdentifier: 'Grace-Hopper',
      text: 'Hello Grace',
      isInmail: false,
    });
  });

  it('sends from the account named as sender when several are connected', async () => {
    mocks.listConnections.mockResolvedValue([ADA_CONNECTION, ALAN_CONNECTION]);

    await linkedinSendMessageActionHandler(
      {
        sender: 'alan turing',
        recipientProfileUrl: 'grace-hopper',
        messageText: 'Hello Grace',
      },
      ADA_CONTEXT,
    );

    expect(mocks.sendLinkedinMessageToProfile).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ unipileAccountId: 'acc_alan' }),
    );
  });

  it('asks for a sender when several accounts are connected', async () => {
    mocks.listConnections.mockResolvedValue([ADA_CONNECTION, ALAN_CONNECTION]);

    const result = await linkedinSendMessageActionHandler(
      {
        recipientProfileUrl: 'grace-hopper',
        messageText: 'Hello Grace',
      },
      ADA_CONTEXT,
    );

    expect(result).toEqual({
      success: false,
      error:
        'Several LinkedIn accounts are available, set the sender to one of: Ada Lovelace, Alan Turing.',
    });
    expect(mocks.sendLinkedinMessageToProfile).not.toHaveBeenCalled();
  });

  it('rejects inputs that are not text instead of throwing', async () => {
    const result = await linkedinSendMessageActionHandler(
      {
        recipientProfileUrl: 42,
        messageText: { text: 'Hello' },
        sender: ['Ada Lovelace'],
      } as unknown as typeof INPUT,
      ADA_CONTEXT,
    );

    expect(result).toEqual({
      success: false,
      error: 'messageText is required.',
    });
    expect(mocks.sendLinkedinMessageToProfile).not.toHaveBeenCalled();
  });

  it('rejects a recipient that is not a LinkedIn profile', async () => {
    const result = await linkedinSendMessageActionHandler(
      {
        recipientProfileUrl: 'https://www.linkedin.com/company/twenty',
        messageText: 'Hello',
      },
      ADA_CONTEXT,
    );

    expect(result.success).toBe(false);
    expect(mocks.listConnections).not.toHaveBeenCalled();
  });

  it('reports a Unipile failure instead of throwing', async () => {
    mocks.sendLinkedinMessageToProfile.mockRejectedValue(
      new Error('Unipile start chat failed (422): recipient unreachable'),
    );

    const result = await linkedinSendMessageActionHandler(
      {
        recipientProfileUrl: 'grace-hopper',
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

    const result = await linkedinSendMessageActionHandler(
      { ...INPUT, sender: 'Grace Personal' },
      ADA_CONTEXT,
    );

    expect(result).toEqual({
      success: false,
      error:
        'No LinkedIn account you can send from matches "Grace Personal". Available accounts: Ada Lovelace.',
    });
    expect(mocks.sendLinkedinMessageToProfile).not.toHaveBeenCalled();
  });

  it('only sends from workspace-wide accounts when the run has no member', async () => {
    mocks.listConnections.mockResolvedValue([
      GRACE_PERSONAL_CONNECTION,
      SALES_WORKSPACE_CONNECTION,
    ]);

    const result = await linkedinSendMessageActionHandler(INPUT, {
      userWorkspaceId: null,
    });

    expect(result.success).toBe(true);
    expect(mocks.sendLinkedinMessageToProfile).toHaveBeenCalledTimes(1);
    expect(mocks.sendLinkedinMessageToProfile).not.toHaveBeenCalledWith(
      expect.objectContaining({ unipileAccountId: 'acc_grace' }),
    );
  });

  it('refuses personal accounts when the run has no member', async () => {
    mocks.listConnections.mockResolvedValue([GRACE_PERSONAL_CONNECTION]);

    const result = await linkedinSendMessageActionHandler(INPUT, {
      userWorkspaceId: null,
    });

    expect(result.success).toBe(false);
    expect(mocks.sendLinkedinMessageToProfile).not.toHaveBeenCalled();
  });

  it('starts the conversation with an InMail when asked', async () => {
    await linkedinSendMessageActionHandler(
      { ...INPUT, sendAsInmail: true },
      ADA_CONTEXT,
    );

    expect(mocks.sendLinkedinMessageToProfile).toHaveBeenCalledWith(
      expect.objectContaining({ isInmail: true }),
    );
  });
});
