import { beforeEach, describe, expect, it, vi } from 'vitest';

import { type UnipileMessage } from 'src/unipile/types/unipile-message.type';
import { type UnipileMessageReceipt } from 'src/unipile/types/unipile-message-receipt.type';
import { type UnipileUserRelation } from 'src/unipile/types/unipile-user-relation.type';
import { type UnipileWebhookEvent } from 'src/unipile/types/unipile-webhook-event.type';

const mocks = vi.hoisted(() => ({
  listConnections: vi.fn(),
  enqueueJobs: vi.fn(),
  listMessageChannels: vi.fn(),
  ingestMessages: vi.fn(),
  uploadMessageAttachment: vi.fn(),
  reportConnectionAuthFailure: vi.fn(),
  emitEvent: vi.fn(),
  kvGet: vi.fn(),
  kvSet: vi.fn(),
  getUnipileUser: vi.fn(),
  getUnipileChat: vi.fn(),
  getUnipileMessageIfExists: vi.fn(),
  downloadUnipileMessageAttachment: vi.fn(),
  query: vi.fn(),
  mutation: vi.fn(),
}));

vi.mock('twenty-sdk/define', () => ({
  defineLogicFunction: (config: unknown) => config,
}));

vi.mock('twenty-sdk/logic-function', () => ({
  RetryableLogicFunctionError: class RetryableLogicFunctionError extends Error {
    name = 'RetryableLogicFunctionError';
  },
  listConnections: mocks.listConnections,
  enqueueJobs: mocks.enqueueJobs,
  listMessageChannels: mocks.listMessageChannels,
  ingestMessages: mocks.ingestMessages,
  uploadMessageAttachment: mocks.uploadMessageAttachment,
  reportConnectionAuthFailure: mocks.reportConnectionAuthFailure,
  emitEvent: mocks.emitEvent,
  kv: { get: mocks.kvGet, set: mocks.kvSet },
}));

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: class {
    query = mocks.query;
    mutation = mocks.mutation;
  },
}));

vi.mock('src/unipile/utils/get-unipile-user.util', () => ({
  getUnipileUser: mocks.getUnipileUser,
}));

vi.mock('src/unipile/utils/get-unipile-chat.util', () => ({
  getUnipileChat: mocks.getUnipileChat,
}));

vi.mock('src/unipile/utils/get-unipile-message-if-exists.util', () => ({
  getUnipileMessageIfExists: mocks.getUnipileMessageIfExists,
}));

vi.mock('src/unipile/utils/download-unipile-message-attachment.util', () => ({
  downloadUnipileMessageAttachment: mocks.downloadUnipileMessageAttachment,
}));

const { UnipileRateLimitError, UnipileRequestError } =
  await import('src/unipile/utils/request-unipile.util');

const { linkedinHandleWebhookEventHandler } =
  await import('src/logic-functions/linkedin-handle-webhook-event');

const CHANNEL_HANDLE = 'linkedin.com/in/martin-muller';

const DAPHNE = {
  id: 'ACoDAPHNE',
  display_name: 'Daphné Müller',
  profile_url: 'https://www.linkedin.com/in/ACoDAPHNE',
};

const buildMessageEvent = (
  payload: Pick<UnipileMessage, 'sender_id' | 'is_sender'> &
    Partial<UnipileMessage>,
): Extract<UnipileWebhookEvent, { type: 'message.new' }> => ({
  id: 'evt_1',
  created_at: '2026-10-29T07:44:08.382Z',
  account_id: 'acc_1',
  account_provider: 'linkedin',
  type: 'message.new',
  payload: {
    id: 'message-1',
    chat_id: 'chat-1',
    text: 'Hello',
    timestamp: '2026-10-29T07:44:08.382Z',
    is_deleted: false,
    is_event: false,
    provider: 'linkedin',
    ...payload,
  },
});

const buildMessageUpdateEvent = (
  payload: Parameters<typeof buildMessageEvent>[0],
): UnipileWebhookEvent => ({
  ...buildMessageEvent(payload),
  type: 'message.update',
});

const MESSAGE_DELETE_EVENT: UnipileWebhookEvent = {
  ...buildMessageEvent({ sender_id: DAPHNE.id, is_sender: false }),
  type: 'message.delete',
};

const EVENT_ENVELOPE = {
  id: 'evt_1',
  created_at: '2026-10-29T07:44:08.382Z',
  account_id: 'acc_1',
  account_provider: 'linkedin',
} as const;

const buildRelationEvent = (
  payload: UnipileUserRelation,
): UnipileWebhookEvent => ({
  ...EVENT_ENVELOPE,
  type: 'relation.new',
  payload,
});

const buildReadEvent = (
  payload: Partial<UnipileMessageReceipt> = {},
): UnipileWebhookEvent => ({
  ...EVENT_ENVELOPE,
  type: 'message.receipt.read',
  payload: {
    chat_id: 'chat-1',
    message_id: 'message-1',
    user_id: DAPHNE.id,
    timestamp: '2026-10-29T08:00:00.000Z',
    ...payload,
  },
});

const DAPHNE_PERSON = {
  people: {
    edges: [
      {
        node: {
          id: 'person-id',
          linkedinLink: {
            primaryLinkUrl: 'https://www.linkedin.com/in/daphne-muller',
          },
        },
      },
    ],
  },
};

describe('linkedinHandleWebhookEventHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listConnections.mockResolvedValue([
      { id: 'connection-id', externalAccountId: 'acc_1' },
    ]);
    mocks.listMessageChannels.mockResolvedValue([
      { id: 'channel-id', handle: CHANNEL_HANDLE },
    ]);
    mocks.kvGet.mockImplementation(async (key: string) =>
      key === 'linkedin-settings:connection-id'
        ? { importPolicy: 'ALL' }
        : null,
    );
    mocks.ingestMessages.mockResolvedValue([]);
    mocks.query.mockResolvedValue({ people: { edges: [] } });
    mocks.getUnipileChat.mockResolvedValue({
      id: 'chat-1',
      name: 'Daphné Müller',
      is_group: false,
      is_1to1: true,
      user: DAPHNE,
    });
    mocks.mutation.mockResolvedValue({ createPerson: { id: 'created-id' } });
    mocks.getUnipileUser.mockResolvedValue({
      ...DAPHNE,
      public_identifier: 'daphne-muller',
    });
  });

  it('ingests a received message under the sender public profile URL', async () => {
    await expect(
      linkedinHandleWebhookEventHandler(
        buildMessageEvent({
          sender_id: DAPHNE.id,
          sender: DAPHNE,
          is_sender: false,
        }),
      ),
    ).resolves.toEqual({ handled: true });

    expect(mocks.ingestMessages).toHaveBeenCalledExactlyOnceWith({
      messageChannelId: 'channel-id',
      messages: [
        expect.objectContaining({
          externalId: 'message-1',
          threadExternalId: 'chat-1',
          participants: [
            {
              role: 'FROM',
              handle: 'https://www.linkedin.com/in/daphne-muller',
              displayName: 'Daphné Müller',
            },
            { role: 'TO', handle: CHANNEL_HANDLE },
          ],
        }),
      ],
    });
  });

  it('ingests the new text of an edited message, flagged as edited', async () => {
    mocks.getUnipileMessageIfExists.mockResolvedValue({
      text: 'Hello, see you at 3pm',
      is_deleted: false,
      is_edited: true,
    });

    await expect(
      linkedinHandleWebhookEventHandler(
        buildMessageUpdateEvent({
          sender_id: DAPHNE.id,
          sender: DAPHNE,
          is_sender: false,
          text: 'Hello, see you at 3pm',
          is_edited: true,
        }),
      ),
    ).resolves.toEqual({ handled: true });

    expect(mocks.ingestMessages).toHaveBeenCalledExactlyOnceWith({
      messageChannelId: 'channel-id',
      messages: [
        expect.objectContaining({
          externalId: 'message-1',
          text: 'Hello, see you at 3pm',
          isEdited: true,
        }),
      ],
    });
    expect(mocks.getUnipileMessageIfExists).toHaveBeenCalledExactlyOnceWith({
      accountId: 'acc_1',
      chatId: 'chat-1',
      messageId: 'message-1',
      deadlineAtMs: expect.any(Number),
    });
  });

  it('keeps the latest text when an older edit is handled after a newer one', async () => {
    const buildEdit = (text: string) =>
      buildMessageUpdateEvent({
        sender_id: DAPHNE.id,
        sender: DAPHNE,
        is_sender: false,
        text,
        is_edited: true,
      });
    const currentMessage = (text: string) => ({
      text,
      is_deleted: false,
      is_edited: true,
    });

    mocks.getUnipileMessageIfExists
      .mockResolvedValueOnce(currentMessage('Hello, see you at 3pm'))
      .mockResolvedValueOnce(currentMessage('Hello, see you at 4pm'))
      .mockResolvedValueOnce(currentMessage('Hello, see you at 4pm'));

    await linkedinHandleWebhookEventHandler(buildEdit('Hello, see you at 3pm'));
    await linkedinHandleWebhookEventHandler(buildEdit('Hello, see you at 4pm'));
    await linkedinHandleWebhookEventHandler(buildEdit('Hello, see you at 3pm'));

    expect(mocks.ingestMessages).toHaveBeenLastCalledWith({
      messageChannelId: 'channel-id',
      messages: [
        expect.objectContaining({
          externalId: 'message-1',
          text: 'Hello, see you at 4pm',
          isEdited: true,
        }),
      ],
    });
  });

  it('soft-deletes a deleted message and its association', async () => {
    mocks.query.mockResolvedValue({
      messageChannelMessageAssociations: {
        edges: [{ node: { id: 'association-id', messageId: 'message-id' } }],
      },
    });

    await expect(
      linkedinHandleWebhookEventHandler(MESSAGE_DELETE_EVENT),
    ).resolves.toEqual({ handled: true });

    expect(mocks.query).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        messageChannelMessageAssociations: expect.objectContaining({
          __args: {
            filter: {
              messageChannelId: { eq: 'channel-id' },
              messageExternalId: { eq: 'message-1' },
            },
          },
        }),
      }),
    );
    expect(mocks.mutation).toHaveBeenNthCalledWith(1, {
      deleteMessages: {
        __args: { filter: { id: { in: ['message-id'] } } },
        id: true,
      },
    });
    expect(mocks.mutation).toHaveBeenNthCalledWith(2, {
      deleteMessageChannelMessageAssociations: {
        __args: { filter: { id: { in: ['association-id'] } } },
        id: true,
      },
    });
    expect(mocks.ingestMessages).not.toHaveBeenCalled();
  });

  it('skips a deleted message that is not in Twenty', async () => {
    mocks.query.mockResolvedValue({
      messageChannelMessageAssociations: { edges: [] },
    });

    await expect(
      linkedinHandleWebhookEventHandler(MESSAGE_DELETE_EVENT),
    ).resolves.toEqual({ handled: false, reason: 'Message is not in Twenty' });

    expect(mocks.mutation).not.toHaveBeenCalled();
  });

  it('skips an edit of a message that no longer exists', async () => {
    mocks.getUnipileMessageIfExists.mockResolvedValue(undefined);

    await expect(
      linkedinHandleWebhookEventHandler(
        buildMessageUpdateEvent({
          sender_id: DAPHNE.id,
          sender: DAPHNE,
          is_sender: false,
          is_edited: true,
        }),
      ),
    ).resolves.toEqual({ handled: false, reason: 'Message no longer exists' });

    expect(mocks.ingestMessages).not.toHaveBeenCalled();
  });

  it('ignores an update that is not an edit, without reading the chat', async () => {
    await expect(
      linkedinHandleWebhookEventHandler(
        buildMessageUpdateEvent({
          sender_id: DAPHNE.id,
          sender: DAPHNE,
          is_sender: false,
        }),
      ),
    ).resolves.toEqual({ handled: false, reason: 'Message was not edited' });

    expect(mocks.getUnipileMessageIfExists).not.toHaveBeenCalled();
    expect(mocks.getUnipileChat).not.toHaveBeenCalled();
    expect(mocks.ingestMessages).not.toHaveBeenCalled();
  });

  it('does not emit Message Received for an edited message', async () => {
    mocks.getUnipileMessageIfExists.mockResolvedValue({
      text: 'Hello',
      is_deleted: false,
      is_edited: true,
    });
    mocks.ingestMessages.mockResolvedValue([
      {
        externalId: 'message-1',
        messageId: 'message-id',
        messageThreadId: 'thread-id',
        hasAttachments: false,
      },
    ]);

    await linkedinHandleWebhookEventHandler(
      buildMessageUpdateEvent({
        sender_id: DAPHNE.id,
        sender: DAPHNE,
        is_sender: false,
        is_edited: true,
      }),
    );

    expect(mocks.emitEvent).not.toHaveBeenCalled();
  });

  it('stores the image of a received message as a message attachment', async () => {
    mocks.downloadUnipileMessageAttachment.mockResolvedValue({
      content: Buffer.from('png'),
      rateLimit: { limit: 100, remaining: 1, resetAtMs: Date.now() + 1_000 },
    });
    mocks.ingestMessages.mockResolvedValue([
      {
        externalId: 'message-1',
        messageId: 'message-id',
        messageThreadId: 'thread-id',
        hasAttachments: false,
      },
    ]);
    mocks.uploadMessageAttachment.mockResolvedValue({
      fileId: 'file-id',
      label: 'linkedin-image.png',
    });

    await expect(
      linkedinHandleWebhookEventHandler(
        buildMessageEvent({
          sender_id: DAPHNE.id,
          sender: DAPHNE,
          is_sender: false,
          text: '',
          attachments: [
            { id: 'attachment-1', type: 'img', mimetype: 'image/png' },
          ],
        }),
      ),
    ).resolves.toEqual({ handled: true });

    expect(
      mocks.downloadUnipileMessageAttachment,
    ).toHaveBeenCalledExactlyOnceWith({
      accountId: 'acc_1',
      chatId: 'chat-1',
      messageId: 'message-1',
      attachmentId: 'attachment-1',
      maxSizeBytes: 25 * 1024 * 1024,
      deadlineAtMs: expect.any(Number),
    });
    expect(mocks.uploadMessageAttachment).toHaveBeenCalledExactlyOnceWith({
      filename: 'linkedin-image.png',
      content: new Uint8Array(Buffer.from('png')),
      signal: expect.any(AbortSignal),
    });
    expect(mocks.ingestMessages).toHaveBeenCalledTimes(2);
    expect(mocks.ingestMessages.mock.calls[1][0].messages).toEqual([
      expect.objectContaining({
        externalId: 'message-1',
        attachments: [{ fileId: 'file-id', label: 'linkedin-image.png' }],
      }),
    ]);
  });

  it('imports a group message from a stranger when another member is a contact', async () => {
    const ada = {
      id: 'ACoADA',
      display_name: 'Ada Lovelace',
      public_identifier: 'ada',
    };

    mocks.getUnipileChat.mockResolvedValue({
      id: 'chat-1',
      name: 'Founders',
      is_group: true,
      is_1to1: false,
      participants: [
        { is_self: false, user: ada },
        { is_self: false, user: DAPHNE },
      ],
    });
    mocks.query.mockImplementation(async (query: unknown) =>
      JSON.stringify(query).includes('in/ada')
        ? {
            people: {
              edges: [
                {
                  node: {
                    id: 'ada-id',
                    linkedinLink: {
                      primaryLinkUrl: 'https://www.linkedin.com/in/ada',
                    },
                  },
                },
              ],
            },
          }
        : { people: { edges: [] } },
    );

    await expect(
      linkedinHandleWebhookEventHandler(
        buildMessageEvent({
          sender_id: DAPHNE.id,
          sender: DAPHNE,
          is_sender: false,
        }),
      ),
    ).resolves.toEqual({ handled: true });

    expect(mocks.ingestMessages).toHaveBeenCalledOnce();
    expect(mocks.getUnipileUser).not.toHaveBeenCalled();
  });

  it('ingests a sent message to the chat counterpart public profile URL', async () => {
    mocks.getUnipileChat.mockResolvedValue({
      id: 'chat-1',
      name: 'Daphné Müller',
      is_group: false,
      is_1to1: true,
      user: DAPHNE,
    });

    await linkedinHandleWebhookEventHandler(
      buildMessageEvent({ sender_id: 'ACoMARTIN', is_sender: true }),
    );

    expect(mocks.ingestMessages).toHaveBeenCalledTimes(1);
    expect(mocks.getUnipileChat).toHaveBeenCalledExactlyOnceWith({
      accountId: 'acc_1',
      chatId: 'chat-1',
      deadlineAtMs: expect.any(Number),
    });
    expect(
      mocks.ingestMessages.mock.calls[0][0].messages[0].participants,
    ).toEqual([
      { role: 'FROM', handle: CHANNEL_HANDLE },
      {
        role: 'TO',
        handle: 'https://www.linkedin.com/in/daphne-muller',
        displayName: 'Daphné Müller',
        personId: 'created-id',
      },
    ]);
    expect(mocks.mutation).toHaveBeenCalledExactlyOnceWith({
      createPerson: {
        __args: {
          data: {
            id: expect.stringMatching(
              /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
            ),
            name: { firstName: 'Daphné', lastName: 'Müller' },
            linkedinLink: {
              primaryLinkUrl: 'https://www.linkedin.com/in/daphne-muller',
            },
          },
        },
        id: true,
      },
    });
  });

  it('ingests a new message of a conversation the member selected, as it arrives', async () => {
    mocks.kvGet.mockImplementation(async (key: string) =>
      key === 'linkedin-settings:connection-id'
        ? {
            importPolicy: 'SELECTED',
            selectedChats: [{ id: 'chat-1', name: 'Daphné Müller' }],
          }
        : null,
    );

    await expect(
      linkedinHandleWebhookEventHandler(
        buildMessageEvent({
          sender_id: DAPHNE.id,
          sender: DAPHNE,
          is_sender: false,
        }),
      ),
    ).resolves.toEqual({ handled: true });
    expect(mocks.ingestMessages).toHaveBeenCalledOnce();
  });

  it('leaves out a message of a conversation the member did not select, without reading it', async () => {
    mocks.kvGet.mockImplementation(async (key: string) =>
      key === 'linkedin-settings:connection-id'
        ? {
            importPolicy: 'SELECTED',
            selectedChats: [{ id: 'chat-2', name: 'chat-2' }],
          }
        : null,
    );

    await expect(
      linkedinHandleWebhookEventHandler(
        buildMessageEvent({
          sender_id: DAPHNE.id,
          sender: DAPHNE,
          is_sender: false,
        }),
      ),
    ).resolves.toEqual({
      handled: false,
      reason: 'Conversation is not selected',
    });
    expect(mocks.getUnipileChat).not.toHaveBeenCalled();
    expect(mocks.ingestMessages).not.toHaveBeenCalled();
  });

  it.each([
    [
      'Unipile answers 503',
      new UnipileRequestError('Service unavailable', 503),
    ],
    ['the network drops', new TypeError('fetch failed')],
  ])('asks for the job to be retried when %s', async (_case, error) => {
    mocks.getUnipileChat.mockRejectedValue(error);

    await expect(
      linkedinHandleWebhookEventHandler(
        buildMessageEvent({
          sender_id: DAPHNE.id,
          sender: DAPHNE,
          is_sender: false,
        }),
      ),
    ).rejects.toMatchObject({
      name: 'RetryableLogicFunctionError',
      message: error.message,
    });
    expect(mocks.ingestMessages).not.toHaveBeenCalled();
  });

  it.each([
    [
      'the chat',
      () =>
        mocks.getUnipileChat.mockRejectedValue(
          new UnipileRateLimitError('Retry in 60 seconds.', 61),
        ),
      61,
    ],
    [
      'a profile',
      () =>
        mocks.getUnipileUser.mockRejectedValue(
          new UnipileRateLimitError('Retry in 2 hours.', 7201),
        ),
      7201,
    ],
  ])(
    'runs the event again once the rate limit on %s has reset, not before',
    async (_case, rateLimit, retryAfterSeconds) => {
      rateLimit();

      const event = buildMessageEvent({
        sender_id: DAPHNE.id,
        sender: DAPHNE,
        is_sender: false,
      });

      await expect(linkedinHandleWebhookEventHandler(event)).resolves.toEqual({
        handled: false,
        reason: `Rate limited, retried in ${retryAfterSeconds}s`,
      });
      expect(mocks.enqueueJobs).toHaveBeenCalledExactlyOnceWith({
        logicFunctionUniversalIdentifier: expect.any(String),
        jobs: [
          {
            jobId: 'linkedin-webhook-event-evt_1-rate-limit-1',
            payload: { ...event, rateLimitRetryCount: 1 },
          },
        ],
        delayMs: retryAfterSeconds * 1000,
      });
    },
  );

  it('stops waiting for a rate limit that never resets and lets the queue decide', async () => {
    mocks.getUnipileChat.mockRejectedValue(
      new UnipileRateLimitError('Retry in 60 seconds.', 61),
    );

    await expect(
      linkedinHandleWebhookEventHandler({
        ...buildMessageEvent({
          sender_id: DAPHNE.id,
          sender: DAPHNE,
          is_sender: false,
        }),
        rateLimitRetryCount: 3,
      }),
    ).rejects.toMatchObject({ name: 'RetryableLogicFunctionError' });
    expect(mocks.enqueueJobs).not.toHaveBeenCalled();
  });

  it('gives Unipile no longer than the job has left to return the chat and the profile', async () => {
    vi.useFakeTimers({ now: 0 });

    await linkedinHandleWebhookEventHandler(
      buildMessageEvent({
        sender_id: DAPHNE.id,
        sender: DAPHNE,
        is_sender: false,
      }),
    );

    expect(mocks.getUnipileChat).toHaveBeenCalledWith(
      expect.objectContaining({ deadlineAtMs: 20_000 }),
    );
    expect(mocks.getUnipileUser).toHaveBeenCalledWith(
      expect.objectContaining({ deadlineAtMs: 20_000 }),
    );

    vi.useRealTimers();
  });

  it('fails without a retry on an error another attempt would not fix', async () => {
    mocks.getUnipileChat.mockRejectedValue(
      new UnipileRequestError('Chat not found', 404),
    );

    await expect(
      linkedinHandleWebhookEventHandler(
        buildMessageEvent({
          sender_id: DAPHNE.id,
          sender: DAPHNE,
          is_sender: false,
        }),
      ),
    ).rejects.toMatchObject({ name: 'UnipileRequestError' });
  });

  it('ignores events of accounts no connection owns', async () => {
    mocks.listConnections.mockResolvedValue([]);

    await expect(
      linkedinHandleWebhookEventHandler(
        buildMessageEvent({ sender_id: DAPHNE.id, is_sender: false }),
      ),
    ).resolves.toEqual({ handled: false, reason: 'Unknown LinkedIn account' });
    expect(mocks.ingestMessages).not.toHaveBeenCalled();
  });

  describe('account status', () => {
    const buildAccountStatusEvent = (
      type: 'account.status.disconnected' | 'account.status.errored',
    ): UnipileWebhookEvent => ({
      id: 'evt_status',
      created_at: '2026-10-29T07:44:08.382Z',
      account_id: 'acc_1',
      account_provider: 'linkedin',
      type,
      payload: {},
    });

    it('asks the member to reconnect when the account is signed out', async () => {
      await expect(
        linkedinHandleWebhookEventHandler(
          buildAccountStatusEvent('account.status.disconnected'),
        ),
      ).resolves.toEqual({ handled: true });
      expect(mocks.reportConnectionAuthFailure).toHaveBeenCalledWith({
        connectionId: 'connection-id',
        reason: 'account.status.disconnected',
      });
    });

    it('keeps the connection usable through a transient account error', async () => {
      await expect(
        linkedinHandleWebhookEventHandler(
          buildAccountStatusEvent('account.status.errored'),
        ),
      ).resolves.toEqual({ handled: false, reason: 'Transient account error' });
      expect(mocks.reportConnectionAuthFailure).not.toHaveBeenCalled();
    });
  });

  describe('new connection', () => {
    it('emits a new connection event for the Person the profile links to', async () => {
      mocks.query.mockResolvedValue(DAPHNE_PERSON);

      await expect(
        linkedinHandleWebhookEventHandler(
          buildRelationEvent({
            id: 'relation-1',
            created_at: '2026-10-29T05:00:00.000Z',
            user: {
              ...DAPHNE,
              public_identifier: 'daphne-muller',
              first_name: 'Daphné',
              last_name: 'Müller',
            },
          }),
        ),
      ).resolves.toEqual({ handled: true });

      expect(mocks.emitEvent).toHaveBeenCalledExactlyOnceWith({
        eventUniversalIdentifier: expect.any(String),
        id: expect.stringMatching(/^linkedin-new-connection\.[0-9a-f]{64}$/),
        properties: {
          connectedAccountId: 'connection-id',
          accountProfileUrl: CHANNEL_HANDLE,
          accountProfileHandle: 'martin-muller',
          personId: 'person-id',
          profileUrl: 'https://www.linkedin.com/in/daphne-muller',
          handle: 'daphne-muller',
          name: 'Daphné Müller',
          firstName: 'Daphné',
          lastName: 'Müller',
          connectedAt: '2026-10-29T05:00:00.000Z',
        },
      });
    });

    it('looks up the public profile of a connection Unipile only knows by id, and leaves the Person out when none matches', async () => {
      await linkedinHandleWebhookEventHandler(
        buildRelationEvent({ id: 'relation-1', user: DAPHNE }),
      );

      expect(mocks.getUnipileUser).toHaveBeenCalledOnce();
      expect(mocks.emitEvent).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({
          properties: expect.not.objectContaining({
            personId: expect.anything(),
          }),
        }),
      );
      expect(mocks.emitEvent.mock.calls[0][0].properties).toMatchObject({
        profileUrl: 'https://www.linkedin.com/in/daphne-muller',
        connectedAt: EVENT_ENVELOPE.created_at,
      });
    });
  });

  describe('message read', () => {
    const mockMessageAssociation = (direction: 'INCOMING' | 'OUTGOING') =>
      mocks.query.mockImplementation(async (query: object) =>
        'messageChannelMessageAssociations' in query
          ? {
              messageChannelMessageAssociations: {
                edges: [
                  {
                    node: {
                      direction,
                      messageId: 'message-record-id',
                      message: { messageThreadId: 'thread-record-id' },
                    },
                  },
                ],
              },
            }
          : DAPHNE_PERSON,
      );

    it('emits a message read event when a counterpart reads a message the account sent', async () => {
      mockMessageAssociation('OUTGOING');

      await expect(
        linkedinHandleWebhookEventHandler(buildReadEvent()),
      ).resolves.toEqual({ handled: true });

      expect(mocks.query).toHaveBeenCalledWith(
        expect.objectContaining({
          messageChannelMessageAssociations: expect.objectContaining({
            __args: {
              filter: {
                messageChannelId: { eq: 'channel-id' },
                messageExternalId: { eq: 'message-1' },
              },
              first: 1,
            },
          }),
        }),
      );
      expect(mocks.emitEvent).toHaveBeenCalledExactlyOnceWith({
        eventUniversalIdentifier: expect.any(String),
        id: expect.stringMatching(/^linkedin-message-read\.[0-9a-f]{64}$/),
        properties: {
          connectedAccountId: 'connection-id',
          accountProfileUrl: CHANNEL_HANDLE,
          accountProfileHandle: 'martin-muller',
          messageId: 'message-record-id',
          messageThreadId: 'thread-record-id',
          readerPersonId: 'person-id',
          readerProfileUrl: 'https://www.linkedin.com/in/daphne-muller',
          readerHandle: 'daphne-muller',
          readAt: '2026-10-29T08:00:00.000Z',
        },
      });
    });

    it('ignores the account reading a message it received', async () => {
      mockMessageAssociation('INCOMING');

      await expect(
        linkedinHandleWebhookEventHandler(buildReadEvent()),
      ).resolves.toEqual({
        handled: false,
        reason: 'Message was not sent by the account',
      });
      expect(mocks.emitEvent).not.toHaveBeenCalled();
    });

    it('retries a receipt that arrives before its message is imported', async () => {
      mocks.query.mockResolvedValue({
        messageChannelMessageAssociations: { edges: [] },
      });
      const event = buildReadEvent();

      await expect(linkedinHandleWebhookEventHandler(event)).resolves.toEqual({
        handled: false,
        reason: 'Message is not in Twenty yet, retried in 60s',
      });
      expect(mocks.enqueueJobs).toHaveBeenCalledExactlyOnceWith({
        logicFunctionUniversalIdentifier: expect.any(String),
        jobs: [
          {
            jobId: 'linkedin-webhook-event-evt_1-message-read-1',
            payload: { ...event, messageReadRetryCount: 1 },
          },
        ],
        delayMs: 60_000,
      });
      expect(mocks.emitEvent).not.toHaveBeenCalled();

      mockMessageAssociation('OUTGOING');

      await expect(
        linkedinHandleWebhookEventHandler({
          ...event,
          messageReadRetryCount: 1,
        }),
      ).resolves.toEqual({ handled: true });
      expect(mocks.emitEvent).toHaveBeenCalledOnce();
    });

    it('waits longer for each retry, to outlast a postponed import', async () => {
      mocks.query.mockResolvedValue({
        messageChannelMessageAssociations: { edges: [] },
      });

      await linkedinHandleWebhookEventHandler({
        ...buildReadEvent(),
        messageReadRetryCount: 3,
      });

      expect(mocks.enqueueJobs).toHaveBeenCalledWith(
        expect.objectContaining({ delayMs: 2 * 60 * 60 * 1000 }),
      );
    });

    it.each([
      [
        'retries',
        'HTTP 503 Service Unavailable',
        'RetryableLogicFunctionError',
      ],
      ['does not retry', 'HTTP 400 Bad Request', 'Error'],
    ])(
      '%s the job when the event fails to emit with %s',
      async (_case, failure, errorName) => {
        mockMessageAssociation('OUTGOING');
        mocks.emitEvent.mockRejectedValueOnce(
          new Error(`emitEvent() failed: ${failure}`),
        );

        await expect(
          linkedinHandleWebhookEventHandler(buildReadEvent()),
        ).rejects.toMatchObject({ name: errorName });
      },
    );

    it('does not wait for a conversation that is not selected for import', async () => {
      mocks.kvGet.mockImplementation(async (key: string) =>
        key === 'linkedin-settings:connection-id'
          ? { importPolicy: 'SELECTED', selectedChats: [] }
          : null,
      );

      await expect(
        linkedinHandleWebhookEventHandler(buildReadEvent()),
      ).resolves.toEqual({
        handled: false,
        reason: 'Conversation is not selected',
      });
      expect(mocks.query).not.toHaveBeenCalled();
      expect(mocks.enqueueJobs).not.toHaveBeenCalled();
    });

    it('gives up on a message that never gets imported into Twenty', async () => {
      mocks.query.mockResolvedValue({
        messageChannelMessageAssociations: { edges: [] },
      });

      await expect(
        linkedinHandleWebhookEventHandler({
          ...buildReadEvent(),
          messageReadRetryCount: 6,
        }),
      ).resolves.toEqual({
        handled: false,
        reason: 'Message is not in Twenty',
      });
      expect(mocks.enqueueJobs).not.toHaveBeenCalled();
      expect(mocks.getUnipileChat).not.toHaveBeenCalled();
      expect(mocks.emitEvent).not.toHaveBeenCalled();
    });

    it('keeps the event id within 128 characters for real-length ids', async () => {
      const longMemberId = 'ACoAAA' + 'x'.repeat(35);

      mockMessageAssociation('OUTGOING');
      mocks.kvGet.mockImplementation(async (key: string) =>
        key.startsWith('linkedin-settings:') ? { importPolicy: 'ALL' } : null,
      );
      mocks.listConnections.mockResolvedValue([
        {
          id: '2f2b7f3e-5a0a-4c1b-9d1e-1c6c2a5f8e01',
          externalAccountId: 'acc_1',
        },
      ]);
      mocks.getUnipileChat.mockResolvedValue({
        id: 'chat-1',
        name: 'Daphné Müller',
        is_group: false,
        is_1to1: true,
        user: { ...DAPHNE, id: longMemberId },
      });

      await linkedinHandleWebhookEventHandler(
        buildReadEvent({ user_id: longMemberId }),
      );

      expect(mocks.emitEvent.mock.calls[0][0].id).toMatch(/^[\w.-]{1,128}$/);
    });

    it('ignores a reader who is not a counterpart of the conversation', async () => {
      mockMessageAssociation('OUTGOING');

      await expect(
        linkedinHandleWebhookEventHandler(
          buildReadEvent({ user_id: 'ACoSELF' }),
        ),
      ).resolves.toEqual({
        handled: false,
        reason: 'Reader is not in the conversation',
      });
      expect(mocks.emitEvent).not.toHaveBeenCalled();
    });
  });
});
