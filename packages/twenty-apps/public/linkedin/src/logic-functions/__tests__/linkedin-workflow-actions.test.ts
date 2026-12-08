import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as LogicFunctionRuntime from 'twenty-sdk/logic-function';

import {
  LINKEDIN_LIST_ACCOUNT_OPTIONS_UNIVERSAL_IDENTIFIER,
  LINKEDIN_LIST_RECIPIENT_OPTIONS_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

const mocks = vi.hoisted(() => ({
  listConnections: vi.fn(),
  consumeLinkedinProfileLookupOrThrow: vi.fn(),
  getUnipileUser: vi.fn(),
  getUserChat: vi.fn(),
  sendMessage: vi.fn(),
  createRelationRequest: vi.fn(),
}));

vi.mock('twenty-sdk/logic-function', async (importOriginal) => ({
  ...(await importOriginal<typeof LogicFunctionRuntime>()),
  listConnections: mocks.listConnections,
}));

vi.mock('@unipile/sdk', () => ({
  UnipileMessaging: class {
    getUserChat = mocks.getUserChat;
    sendMessage = mocks.sendMessage;
  },
  UnipileUsers: class {
    createRelationRequest = mocks.createRelationRequest;
  },
}));

vi.mock('src/unipile/utils/get-unipile-request-options.util', () => ({
  getUnipileRequestOptions: () => ({ auth: 'key', throwOnError: true }),
}));

vi.mock(
  'src/logic-functions/utils/consume-linkedin-profile-lookup-or-throw.util',
  () => ({
    consumeLinkedinProfileLookupOrThrow:
      mocks.consumeLinkedinProfileLookupOrThrow,
  }),
);

vi.mock('src/unipile/utils/get-unipile-user.util', () => ({
  getUnipileUser: mocks.getUnipileUser,
}));

const { linkedinSendMessageActionHandler, default: messageAction } =
  await import('src/logic-functions/linkedin-send-message-action');
const {
  linkedinSendConnectionRequestActionHandler,
  default: connectionRequestAction,
} = await import('src/logic-functions/linkedin-send-connection-request-action');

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
const INPUT = {
  connectedAccountId: CONNECTION.id,
  recipientProfileUrl: 'https://www.linkedin.com/in/Grace-Hopper/',
  messageText: 'Hello Grace',
};

beforeEach(() => {
  vi.resetAllMocks();
  mocks.listConnections.mockResolvedValue([OTHER_CONNECTION, CONNECTION]);
  mocks.getUnipileUser.mockResolvedValue({ id: 'ACoGRACE' });
  mocks.getUserChat.mockResolvedValue({
    data: { data: [{ chat_id: 'chat-1' }] },
  });
  mocks.sendMessage.mockResolvedValue({ data: { message_id: 'message-1' } });
  mocks.createRelationRequest.mockResolvedValue({
    data: { id: 'invitation-1' },
  });
});

describe.each([
  ['message', linkedinSendMessageActionHandler],
  ['connection request', linkedinSendConnectionRequestActionHandler],
] as const)('LinkedIn %s account selection', (_name, runAction) => {
  it('uses the explicitly selected account even when it is not first', async () => {
    const result = await runAction(
      { ...INPUT, connectedAccountId: `  ${CONNECTION.id}  ` },
      CONTEXT,
    );

    expect(result.success).toBe(true);
    expect(mocks.listConnections).toHaveBeenCalledExactlyOnceWith({
      providerName: 'linkedin',
    });
    expect(mocks.getUnipileUser).toHaveBeenCalledExactlyOnceWith({
      accountId: 'acc_ada',
      userId: 'Grace-Hopper',
      deadlineAtMs: expect.any(Number),
    });
  });

  it.each([undefined, null, '', '  ', 42, [CONNECTION.id]])(
    'rejects a missing or invalid account ID (%j)',
    async (connectedAccountId) => {
      expect(
        await runAction({ ...INPUT, connectedAccountId }, CONTEXT),
      ).toEqual({
        success: false,
        error: 'connectedAccountId is required.',
      });
      expect(mocks.listConnections).not.toHaveBeenCalled();
      expect(mocks.getUnipileUser).not.toHaveBeenCalled();
    },
  );

  it.each(['unknown-account', OTHER_CONNECTION.id, CONNECTION.name])(
    'does not fall back when the account ID is unavailable (%s)',
    async (connectedAccountId) => {
      const result = await runAction({ ...INPUT, connectedAccountId }, CONTEXT);

      expect(result.success).toBe(false);
      expect(mocks.getUnipileUser).not.toHaveBeenCalled();
      expect(mocks.sendMessage).not.toHaveBeenCalled();
      expect(mocks.createRelationRequest).not.toHaveBeenCalled();
    },
  );

  it('refuses a personal account when the run has no member', async () => {
    const result = await runAction(INPUT, { userWorkspaceId: null });

    expect(result.success).toBe(false);
    expect(mocks.getUnipileUser).not.toHaveBeenCalled();
  });

  it('accepts a workspace account when the run has no member', async () => {
    mocks.listConnections.mockResolvedValue([
      { ...CONNECTION, scope: 'WORKSPACE' },
    ]);

    const result = await runAction(INPUT, { userWorkspaceId: null });

    expect(result.success).toBe(true);
    expect(mocks.getUnipileUser).toHaveBeenCalledExactlyOnceWith({
      accountId: 'acc_ada',
      userId: 'Grace-Hopper',
      deadlineAtMs: expect.any(Number),
    });
  });

  it('rejects a connection without an external account', async () => {
    mocks.listConnections.mockResolvedValue([
      { ...CONNECTION, externalAccountId: null },
    ]);

    const result = await runAction(INPUT, CONTEXT);

    expect(result.success).toBe(false);
    expect(mocks.getUnipileUser).not.toHaveBeenCalled();
  });

  it('rejects a recipient that is not a LinkedIn profile', async () => {
    const result = await runAction(
      {
        ...INPUT,
        recipientProfileUrl: 'https://www.linkedin.com/company/twenty',
      },
      CONTEXT,
    );

    expect(result.success).toBe(false);
    expect(mocks.listConnections).not.toHaveBeenCalled();
  });

  it('does not send after the profile lookup budget is exhausted', async () => {
    mocks.consumeLinkedinProfileLookupOrThrow.mockRejectedValue(
      new Error('Daily limit reached'),
    );

    expect(await runAction(INPUT, CONTEXT)).toEqual({
      success: false,
      error: 'Daily limit reached',
    });
    expect(mocks.getUnipileUser).not.toHaveBeenCalled();
    expect(mocks.sendMessage).not.toHaveBeenCalled();
    expect(mocks.createRelationRequest).not.toHaveBeenCalled();
  });
});

describe('LinkedIn message action', () => {
  it('sends the message to the existing conversation', async () => {
    expect(await linkedinSendMessageActionHandler(INPUT, CONTEXT)).toEqual({
      success: true,
      chatId: 'chat-1',
      messageId: 'message-1',
    });
    expect(mocks.getUserChat).toHaveBeenCalledExactlyOnceWith({
      auth: 'key',
      throwOnError: true,
      path: { account_id: 'acc_ada', user_id: 'ACoGRACE' },
    });
    expect(mocks.sendMessage).toHaveBeenCalledExactlyOnceWith({
      auth: 'key',
      throwOnError: true,
      path: { account_id: 'acc_ada', chat_id: 'chat-1' },
      body: { text: 'Hello Grace' },
    });
  });

  it.each([undefined, '', '   ', 42])(
    'rejects an invalid message (%j)',
    async (messageText) => {
      expect(
        await linkedinSendMessageActionHandler(
          { ...INPUT, messageText },
          CONTEXT,
        ),
      ).toEqual({
        success: false,
        error: 'messageText is required.',
      });
      expect(mocks.listConnections).not.toHaveBeenCalled();
    },
  );

  it.each(['empty', '404'])(
    'reports a missing conversation (%s)',
    async (response) => {
      if (response === '404') {
        mocks.getUserChat.mockRejectedValue({
          status: 404,
          title: 'Not found',
        });
      } else {
        mocks.getUserChat.mockResolvedValue({ data: { data: [] } });
      }

      expect(await linkedinSendMessageActionHandler(INPUT, CONTEXT)).toEqual({
        success: false,
        error:
          'No existing LinkedIn conversation with this profile. Start the conversation on LinkedIn first.',
      });
      expect(mocks.sendMessage).not.toHaveBeenCalled();
    },
  );

  it('preserves lookup errors other than a missing conversation', async () => {
    mocks.getUserChat.mockRejectedValue({ status: 403, title: 'Forbidden' });

    expect(await linkedinSendMessageActionHandler(INPUT, CONTEXT)).toEqual({
      success: false,
      error: 'Unipile get user chat failed (403): Forbidden',
    });
    expect(mocks.sendMessage).not.toHaveBeenCalled();
  });

  it('returns a failed send without retrying it', async () => {
    mocks.sendMessage.mockRejectedValue({
      status: 429,
      title: 'Too many requests',
    });

    expect(await linkedinSendMessageActionHandler(INPUT, CONTEXT)).toEqual({
      success: false,
      error: 'Unipile send message failed (429): Too many requests',
    });
    expect(mocks.sendMessage).toHaveBeenCalledOnce();
  });
});

describe('LinkedIn connection request action', () => {
  it.each([
    ['  Nice meeting you  ', 'Nice meeting you'],
    ['', undefined],
    [undefined, undefined],
  ])(
    'sends an invitation with an optional note (%j)',
    async (note, expectedNote) => {
      expect(
        await linkedinSendConnectionRequestActionHandler(
          { ...INPUT, note },
          CONTEXT,
        ),
      ).toEqual({
        success: true,
        invitationId: 'invitation-1',
      });
      expect(mocks.createRelationRequest).toHaveBeenCalledExactlyOnceWith({
        auth: 'key',
        throwOnError: true,
        path: { account_id: 'acc_ada' },
        body: { user_id: 'ACoGRACE', message: expectedNote },
      });
    },
  );

  it('returns a failed invitation without retrying it', async () => {
    mocks.createRelationRequest.mockRejectedValue({
      status: 429,
      title: 'Too many requests',
    });

    expect(
      await linkedinSendConnectionRequestActionHandler(INPUT, CONTEXT),
    ).toEqual({
      success: false,
      error: 'Unipile send relation request failed (429): Too many requests',
    });
    expect(mocks.createRelationRequest).toHaveBeenCalledOnce();
  });
});

describe.each([
  ['message', messageAction],
  ['connection request', connectionRequestAction],
])('LinkedIn %s dropdown configuration', (_name, definition) => {
  it('keeps the account option source through SDK validation', () => {
    expect(definition.success).toBe(true);
    expect(
      definition.config.workflowActionTriggerSettings?.inputSchema?.[0]
        .properties?.connectedAccountId,
    ).toEqual({
      type: 'string',
      label: 'Send from',
      optionsLogicFunctionUniversalIdentifier:
        LINKEDIN_LIST_ACCOUNT_OPTIONS_UNIVERSAL_IDENTIFIER,
    });
  });
});

describe('LinkedIn message recipient dropdown configuration', () => {
  it('keeps the recipient option source through SDK validation', () => {
    expect(
      messageAction.config.workflowActionTriggerSettings?.inputSchema?.[0]
        .properties?.recipientProfileUrl,
    ).toEqual({
      type: 'string',
      label: 'Recipient LinkedIn profile',
      optionsLogicFunctionUniversalIdentifier:
        LINKEDIN_LIST_RECIPIENT_OPTIONS_UNIVERSAL_IDENTIFIER,
    });
  });

  it('keeps the connection request recipient a free text input', () => {
    expect(
      connectionRequestAction.config.workflowActionTriggerSettings
        ?.inputSchema?.[0].properties?.recipientProfileUrl,
    ).toEqual({ type: 'string', label: 'Recipient LinkedIn profile' });
  });
});
