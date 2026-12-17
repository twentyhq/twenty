import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as LogicFunctionRuntime from 'twenty-sdk/logic-function';

import { LINKEDIN_LIST_RECIPIENT_OPTIONS_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

const mocks = vi.hoisted(() => ({
  kvGet: vi.fn(),
  kvSet: vi.fn(),
  listConnections: vi.fn(),
  listMessageChannels: vi.fn(),
  consumeLinkedinProfileLookupOrThrow: vi.fn(),
  getUnipileUser: vi.fn(),
  getUserChat: vi.fn(),
  sendMessage: vi.fn(),
  createRelationRequest: vi.fn(),
  downloadSendMessageAttachmentOrThrow: vi.fn(),
}));

vi.mock('twenty-sdk/logic-function', async (importOriginal) => ({
  ...(await importOriginal<typeof LogicFunctionRuntime>()),
  kv: { get: mocks.kvGet, set: mocks.kvSet },
  listConnections: mocks.listConnections,
  listMessageChannels: mocks.listMessageChannels,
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

vi.mock(
  'src/logic-functions/utils/download-send-message-attachment.util',
  () => ({
    downloadSendMessageAttachmentOrThrow:
      mocks.downloadSendMessageAttachmentOrThrow,
  }),
);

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

const ATTACHMENT = {
  filename: 'deck.pdf',
  contentType: 'application/pdf',
  size: 1024,
  downloadUrl: 'https://twenty.example/file/email-attachment/file-1?token=t',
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
    await runAction(
      { ...INPUT, connectedAccountId: `  ${CONNECTION.id}  ` },
      CONTEXT,
    );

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
    'falls back to the member own account without an account ID (%j)',
    async (connectedAccountId) => {
      await runAction({ ...INPUT, connectedAccountId }, CONTEXT);

      expect(mocks.getUnipileUser).toHaveBeenCalledExactlyOnceWith({
        accountId: 'acc_ada',
        userId: 'Grace-Hopper',
        deadlineAtMs: expect.any(Number),
      });
    },
  );

  it('rejects a missing account ID when the member has no account', async () => {
    mocks.listConnections.mockResolvedValue([OTHER_CONNECTION]);

    await expect(
      runAction({ ...INPUT, connectedAccountId: undefined }, CONTEXT),
    ).rejects.toThrow('No LinkedIn account is available to this run.');
    expect(mocks.getUnipileUser).not.toHaveBeenCalled();
  });

  it.each(['unknown-account', OTHER_CONNECTION.id, CONNECTION.name])(
    'does not fall back when the account ID is unavailable (%s)',
    async (connectedAccountId) => {
      await expect(
        runAction({ ...INPUT, connectedAccountId }, CONTEXT),
      ).rejects.toThrow('This LinkedIn account is unavailable');
      expect(mocks.getUnipileUser).not.toHaveBeenCalled();
      expect(mocks.sendMessage).not.toHaveBeenCalled();
      expect(mocks.createRelationRequest).not.toHaveBeenCalled();
    },
  );

  it('refuses a personal account when the run has no member', async () => {
    await expect(runAction(INPUT, { userWorkspaceId: null })).rejects.toThrow(
      'This LinkedIn account is unavailable',
    );
    expect(mocks.getUnipileUser).not.toHaveBeenCalled();
  });

  it('accepts a workspace account when the run has no member', async () => {
    mocks.listConnections.mockResolvedValue([
      { ...CONNECTION, scope: 'WORKSPACE' },
    ]);

    await runAction(INPUT, { userWorkspaceId: null });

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

    await expect(runAction(INPUT, CONTEXT)).rejects.toThrow(
      'This LinkedIn account has no Unipile account. Reconnect it.',
    );
    expect(mocks.getUnipileUser).not.toHaveBeenCalled();
  });

  it('rejects a recipient that is not a LinkedIn profile', async () => {
    await expect(
      runAction(
        {
          ...INPUT,
          recipientProfileUrl: 'https://www.linkedin.com/company/twenty',
        },
        CONTEXT,
      ),
    ).rejects.toThrow('is not a LinkedIn profile URL.');
    expect(mocks.getUnipileUser).not.toHaveBeenCalled();
  });

  it('looks a recipient up once, then reuses its provider id', async () => {
    await runAction(INPUT, CONTEXT);

    expect(mocks.kvSet).toHaveBeenCalledExactlyOnceWith(
      'linkedin-provider-id:Grace-Hopper',
      'ACoGRACE',
    );

    mocks.kvGet.mockResolvedValue('ACoGRACE');
    mocks.consumeLinkedinProfileLookupOrThrow.mockClear();
    mocks.getUnipileUser.mockClear();

    await runAction(INPUT, CONTEXT);

    expect(mocks.kvGet).toHaveBeenLastCalledWith(
      'linkedin-provider-id:Grace-Hopper',
    );
    expect(mocks.consumeLinkedinProfileLookupOrThrow).not.toHaveBeenCalled();
    expect(mocks.getUnipileUser).not.toHaveBeenCalled();
  });

  it('does not send after the profile lookup budget is exhausted', async () => {
    mocks.consumeLinkedinProfileLookupOrThrow.mockRejectedValue(
      new Error('Daily limit reached'),
    );

    await expect(runAction(INPUT, CONTEXT)).rejects.toThrow(
      'Daily limit reached',
    );
    expect(mocks.getUnipileUser).not.toHaveBeenCalled();
    expect(mocks.sendMessage).not.toHaveBeenCalled();
    expect(mocks.createRelationRequest).not.toHaveBeenCalled();
  });
});

describe('LinkedIn message action', () => {
  it('sends the message to the existing conversation', async () => {
    expect(await linkedinSendMessageActionHandler(INPUT, CONTEXT)).toEqual({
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
      await expect(
        linkedinSendMessageActionHandler({ ...INPUT, messageText }, CONTEXT),
      ).rejects.toThrow('messageText is required.');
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

      await expect(
        linkedinSendMessageActionHandler(INPUT, CONTEXT),
      ).rejects.toThrow(
        'No existing LinkedIn conversation with this profile. Start the conversation on LinkedIn first.',
      );
      expect(mocks.sendMessage).not.toHaveBeenCalled();
    },
  );

  it('preserves lookup errors other than a missing conversation', async () => {
    mocks.getUserChat.mockRejectedValue({ status: 403, title: 'Forbidden' });

    await expect(
      linkedinSendMessageActionHandler(INPUT, CONTEXT),
    ).rejects.toThrow('Unipile get user chat failed (403): Forbidden');
    expect(mocks.sendMessage).not.toHaveBeenCalled();
  });

  it('sends the attachments with the message once the conversation is found', async () => {
    mocks.downloadSendMessageAttachmentOrThrow.mockResolvedValue({
      content: Buffer.from('report'),
      contentType: 'application/pdf',
      filename: 'deck.pdf',
    });

    await linkedinSendMessageActionHandler(
      { ...INPUT, messageText: '', attachments: [ATTACHMENT] },
      CONTEXT,
    );

    expect(
      mocks.downloadSendMessageAttachmentOrThrow,
    ).toHaveBeenCalledExactlyOnceWith({
      attachment: ATTACHMENT,
      maxSizeBytes: 25 * 1024 * 1024,
      deadlineAtMs: expect.any(Number),
    });
    expect(mocks.sendMessage).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        path: { account_id: 'acc_ada', chat_id: 'chat-1' },
        body: { text: '' },
        bodySerializer: expect.any(Function),
      }),
    );

    const [{ bodySerializer }] = mocks.sendMessage.mock.calls[0];
    const formData: FormData = bodySerializer();
    const deck = formData.get('attachments[0]');

    if (!(deck instanceof File)) {
      throw new Error('Attachment was not sent as a file');
    }

    expect(formData.get('text')).toBe('');
    expect(deck.name).toBe('deck.pdf');
  });

  it('does not download attachments when there is no conversation', async () => {
    mocks.getUserChat.mockResolvedValue({ data: { data: [] } });

    await expect(
      linkedinSendMessageActionHandler(
        { ...INPUT, attachments: [ATTACHMENT] },
        CONTEXT,
      ),
    ).rejects.toThrow('No existing LinkedIn conversation with this profile.');
    expect(mocks.downloadSendMessageAttachmentOrThrow).not.toHaveBeenCalled();
  });

  it.each([null, 'deck.pdf', [{ filename: 'deck.pdf' }]])(
    'rejects attachments that are not files (%j)',
    async (attachments) => {
      await expect(
        linkedinSendMessageActionHandler({ ...INPUT, attachments }, CONTEXT),
      ).rejects.toThrow('attachments must be a list of files.');
      expect(mocks.listConnections).not.toHaveBeenCalled();
    },
  );

  it('fails on a failed send without retrying it', async () => {
    mocks.sendMessage.mockRejectedValue({
      status: 429,
      title: 'Too many requests',
    });

    await expect(
      linkedinSendMessageActionHandler(INPUT, CONTEXT),
    ).rejects.toThrow('Unipile send message failed (429): Too many requests');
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
      ).toEqual({ invitationId: 'invitation-1' });
      expect(mocks.createRelationRequest).toHaveBeenCalledExactlyOnceWith({
        auth: 'key',
        throwOnError: true,
        path: { account_id: 'acc_ada' },
        body: { user_id: 'ACoGRACE', message: expectedNote },
      });
    },
  );

  it('refuses a note longer than LinkedIn accepts before sending anything', async () => {
    await expect(
      linkedinSendConnectionRequestActionHandler(
        { ...INPUT, note: 'a'.repeat(301) },
        CONTEXT,
      ),
    ).rejects.toThrow(
      'The note is 301 characters long; LinkedIn accepts at most 300.',
    );
    expect(mocks.createRelationRequest).not.toHaveBeenCalled();
  });

  it('fails on a failed invitation without retrying it', async () => {
    mocks.createRelationRequest.mockRejectedValue({
      status: 429,
      title: 'Too many requests',
    });

    await expect(
      linkedinSendConnectionRequestActionHandler(INPUT, CONTEXT),
    ).rejects.toThrow(
      'Unipile send relation request failed (429): Too many requests',
    );
    expect(mocks.createRelationRequest).toHaveBeenCalledOnce();
  });
});

describe.each([
  ['message', messageAction],
  ['connection request', connectionRequestAction],
])('LinkedIn %s dropdown configuration', (_name, definition) => {
  it('takes the sending account as a connection input', () => {
    expect(definition.success).toBe(true);
    expect(
      definition.config.workflowActionTriggerSettings?.inputSchema?.[0]
        .properties?.connectedAccountId,
    ).toEqual({
      type: 'string',
      label: 'Send from',
      format: 'connection',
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
      label: 'Recipient',
      optionsLogicFunctionUniversalIdentifier:
        LINKEDIN_LIST_RECIPIENT_OPTIONS_UNIVERSAL_IDENTIFIER,
    });
  });

  it('keeps the connection request recipient a free text input', () => {
    expect(
      connectionRequestAction.config.workflowActionTriggerSettings
        ?.inputSchema?.[0].properties?.recipientProfileUrl,
    ).toEqual({ type: 'string', label: 'Recipient (eg: john-ternus)' });
  });
});
