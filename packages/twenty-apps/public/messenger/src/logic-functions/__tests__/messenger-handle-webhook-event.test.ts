import { createHash } from 'node:crypto';

import { isNull } from '@sniptt/guards';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { type UnipileMessage } from 'src/unipile/types/unipile-message.type';
import { type UnipileWebhookEvent } from 'src/unipile/types/unipile-webhook-event.type';

const mocks = vi.hoisted(() => ({
  listConnections: vi.fn(),
  enqueueJobs: vi.fn(),
  listMessageChannels: vi.fn(),
  ingestMessages: vi.fn(),
  uploadMessageAttachment: vi.fn(),
  reportConnectionAuthFailure: vi.fn(),
  kvGet: vi.fn(),
  kvSet: vi.fn(),
  getUnipileChat: vi.fn(),
  getUnipileMessageIfExists: vi.fn(),
  listUnipileUserChatIds: vi.fn(),
  listUnipileChatParticipants: vi.fn(),
  downloadUnipileMessageAttachment: vi.fn(),
  query: vi.fn(),
  mutation: vi.fn(),
  restartMessengerHistoryImport: vi.fn(),
  refreshMessengerHistoryImportState: vi.fn(),
  emitEvent: vi.fn(),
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
  kv: { get: mocks.kvGet, set: mocks.kvSet },
  emitEvent: mocks.emitEvent,
}));

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: class {
    query = mocks.query;
    mutation = mocks.mutation;
  },
}));

vi.mock(
  'src/logic-functions/utils/restart-messenger-history-import.util',
  () => ({
    restartMessengerHistoryImport: mocks.restartMessengerHistoryImport,
  }),
);

vi.mock(
  'src/logic-functions/utils/refresh-messenger-history-import-state.util',
  () => ({
    refreshMessengerHistoryImportState:
      mocks.refreshMessengerHistoryImportState,
  }),
);

vi.mock('src/unipile/utils/get-unipile-chat.util', () => ({
  getUnipileChat: mocks.getUnipileChat,
}));

vi.mock('src/unipile/utils/get-unipile-message-if-exists.util', () => ({
  getUnipileMessageIfExists: mocks.getUnipileMessageIfExists,
}));

vi.mock('src/unipile/utils/list-unipile-user-chat-ids.util', () => ({
  listUnipileUserChatIds: mocks.listUnipileUserChatIds,
}));

vi.mock('src/unipile/utils/list-unipile-chat-participants.util', () => ({
  listUnipileChatParticipants: mocks.listUnipileChatParticipants,
}));

vi.mock('src/unipile/utils/download-unipile-message-attachment.util', () => ({
  downloadUnipileMessageAttachment: mocks.downloadUnipileMessageAttachment,
}));

const { UnipileRateLimitError, UnipileRequestError } =
  await import('src/unipile/utils/request-unipile.util');

const { messengerHandleWebhookEventHandler } =
  await import('src/logic-functions/messenger-handle-webhook-event');

const CHANNEL_HANDLE = 'https://www.facebook.com/ada.lovelace';

const DAPHNE_HANDLE = 'https://www.facebook.com/daphne.muller';

const DAPHNE = {
  id: '17841400000000002',
  display_name: 'Daphné Müller',
  public_identifier: 'daphne.muller',
};

const buildMessageEvent = (
  payload: Pick<UnipileMessage, 'sender_id' | 'is_sender'> &
    Partial<UnipileMessage>,
): Extract<UnipileWebhookEvent, { type: 'message.new' }> => ({
  id: 'evt_1',
  created_at: '2026-10-29T07:44:08.382Z',
  account_id: 'acc_1',
  account_provider: 'facebook',
  type: 'message.new',
  payload: {
    id: 'message-1',
    chat_id: 'chat-1',
    text: 'Hello',
    timestamp: '2026-10-29T07:44:08.382Z',
    is_deleted: false,
    is_event: false,
    provider: 'facebook',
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

const INITIAL_SYNC_COMPLETED_EVENT: UnipileWebhookEvent = {
  id: 'evt_2',
  created_at: '2026-10-29T07:44:08.382Z',
  account_id: 'acc_1',
  account_provider: 'facebook',
  type: 'account.initial_sync.completed',
  payload: {},
};

describe('messengerHandleWebhookEventHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    mocks.listConnections.mockResolvedValue([
      { id: 'connection-id', externalAccountId: 'acc_1' },
    ]);
    mocks.listMessageChannels.mockResolvedValue([
      { id: 'channel-id', handle: CHANNEL_HANDLE },
    ]);
    mocks.kvGet.mockImplementation(async (key: string) =>
      key === 'messenger-settings:connection-id'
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
    mocks.listUnipileUserChatIds.mockResolvedValue([]);
    mocks.mutation.mockResolvedValue({ createPerson: { id: 'created-id' } });
  });

  it('ingests a received message under the sender Messenger profile', async () => {
    await expect(
      messengerHandleWebhookEventHandler(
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
              handle: DAPHNE_HANDLE,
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
      messengerHandleWebhookEventHandler(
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

    await messengerHandleWebhookEventHandler(
      buildEdit('Hello, see you at 3pm'),
    );
    await messengerHandleWebhookEventHandler(
      buildEdit('Hello, see you at 4pm'),
    );
    await messengerHandleWebhookEventHandler(
      buildEdit('Hello, see you at 3pm'),
    );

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

  it.each([
    buildMessageEvent({ sender_id: 'me', is_sender: true, text: '' }),
    buildMessageEvent({
      sender_id: 'me',
      is_sender: true,
      text: undefined,
      attachments: [],
    }),
  ])('skips a message with no text and no attachment', async (event) => {
    await expect(messengerHandleWebhookEventHandler(event)).resolves.toEqual({
      handled: false,
      reason: 'Message carries no content',
    });

    expect(mocks.ingestMessages).not.toHaveBeenCalled();
  });

  it('soft-deletes a deleted message', async () => {
    mocks.query.mockResolvedValue({
      messageChannelMessageAssociations: {
        edges: [{ node: { messageId: 'message-id' } }],
      },
    });

    await expect(
      messengerHandleWebhookEventHandler(MESSAGE_DELETE_EVENT),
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
    expect(mocks.mutation).toHaveBeenCalledExactlyOnceWith({
      deleteMessages: {
        __args: { filter: { id: { in: ['message-id'] } } },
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
      messengerHandleWebhookEventHandler(MESSAGE_DELETE_EVENT),
    ).resolves.toEqual({ handled: false, reason: 'Message is not in Twenty' });

    expect(mocks.mutation).not.toHaveBeenCalled();
  });

  it('skips an edit of a message that no longer exists', async () => {
    mocks.getUnipileMessageIfExists.mockResolvedValue(undefined);

    await expect(
      messengerHandleWebhookEventHandler(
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
      messengerHandleWebhookEventHandler(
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

    await messengerHandleWebhookEventHandler(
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
      label: 'messenger-image.png',
    });

    await expect(
      messengerHandleWebhookEventHandler(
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
      filename: 'messenger-image.png',
      content: new Uint8Array(Buffer.from('png')),
      signal: expect.any(AbortSignal),
    });
    expect(mocks.ingestMessages).toHaveBeenCalledTimes(2);
    expect(mocks.ingestMessages.mock.calls[1][0].messages).toEqual([
      expect.objectContaining({
        externalId: 'message-1',
        attachments: [{ fileId: 'file-id', label: 'messenger-image.png' }],
      }),
    ]);
  });

  it('imports a group message from a stranger when another member is a contact', async () => {
    const ada = {
      id: '17841400000000003',
      display_name: 'Ada Lovelace',
      public_identifier: 'ada.byron',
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
      JSON.stringify(query).includes('ada.byron')
        ? {
            people: {
              edges: [
                {
                  node: {
                    id: 'ada-id',
                    messengerProfile: {
                      primaryLinkUrl: 'https://www.facebook.com/ada.byron',
                    },
                  },
                },
              ],
            },
          }
        : { people: { edges: [] } },
    );

    await expect(
      messengerHandleWebhookEventHandler(
        buildMessageEvent({
          sender_id: DAPHNE.id,
          sender: DAPHNE,
          is_sender: false,
        }),
      ),
    ).resolves.toEqual({ handled: true });

    expect(mocks.ingestMessages).toHaveBeenCalledOnce();
  });

  it('links a group message to the members Unipile lists apart from the chat', async () => {
    const ada = {
      id: '17841400000000003',
      display_name: 'Ada Lovelace',
      public_identifier: 'ada.byron',
    };

    mocks.getUnipileChat.mockResolvedValue({
      id: 'chat-1',
      name: 'Founders',
      is_group: true,
      is_1to1: false,
    });
    mocks.listUnipileChatParticipants.mockResolvedValue([
      { is_self: true, user: { id: 'self', display_name: 'Me' } },
      { is_self: false, user: ada },
      { is_self: false, user: DAPHNE },
    ]);
    mocks.query.mockImplementation(async (query: unknown) => ({
      people: {
        edges: JSON.stringify(query).includes('ada.byron')
          ? [
              {
                node: {
                  id: 'ada-id',
                  messengerProfile: {
                    primaryLinkUrl: 'https://www.facebook.com/ada.byron',
                  },
                },
              },
            ]
          : [],
      },
    }));

    await expect(
      messengerHandleWebhookEventHandler(
        buildMessageEvent({
          sender_id: DAPHNE.id,
          sender: DAPHNE,
          is_sender: false,
        }),
      ),
    ).resolves.toEqual({ handled: true });

    expect(
      mocks.ingestMessages.mock.calls[0][0].messages[0].participants.map(
        (participant: { handle: string }) => participant.handle,
      ),
    ).toContain('https://www.facebook.com/ada.byron');
  });

  it('leaves out a message between accounts whose username Messenger hides', async () => {
    const hiddenNumberUser = { id: '17841400000000009', display_name: 'Lee' };

    mocks.getUnipileChat.mockResolvedValue({
      id: 'chat-1',
      name: 'Lee',
      is_group: false,
      is_1to1: true,
      user: hiddenNumberUser,
    });

    await expect(
      messengerHandleWebhookEventHandler(
        buildMessageEvent({
          sender_id: hiddenNumberUser.id,
          sender: hiddenNumberUser,
          is_sender: false,
        }),
      ),
    ).resolves.toEqual({
      handled: false,
      reason: 'Messenger hides the username of the people in this chat',
    });
    expect(mocks.ingestMessages).not.toHaveBeenCalled();
    expect(console.log).toHaveBeenCalledWith(
      '[messenger] event evt_1 (message.new) not handled: Messenger hides the username of the people in this chat',
    );
  });

  it('ingests a sent message to the chat counterpart Messenger profile and creates the person', async () => {
    mocks.getUnipileChat.mockResolvedValue({
      id: 'chat-1',
      name: 'Daphné Müller',
      is_group: false,
      is_1to1: true,
      user: DAPHNE,
    });

    await messengerHandleWebhookEventHandler(
      buildMessageEvent({
        sender_id: '17841400000000001',
        is_sender: true,
      }),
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
        handle: DAPHNE_HANDLE,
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
            messengerProfile: { primaryLinkUrl: DAPHNE_HANDLE },
          },
        },
        id: true,
      },
    });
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
      messengerHandleWebhookEventHandler(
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

  it('runs the event again once the rate limit has reset, not before', async () => {
    mocks.getUnipileChat.mockRejectedValue(
      new UnipileRateLimitError('Retry in 60 seconds.', 61),
    );

    const event = buildMessageEvent({
      sender_id: DAPHNE.id,
      sender: DAPHNE,
      is_sender: false,
    });

    await expect(messengerHandleWebhookEventHandler(event)).resolves.toEqual({
      handled: false,
      reason: 'Rate limited, retried in 61s',
    });
    expect(mocks.enqueueJobs).toHaveBeenCalledExactlyOnceWith({
      logicFunctionUniversalIdentifier: expect.any(String),
      jobs: [
        {
          jobId: 'messenger-webhook-event-evt_1-rate-limit-1',
          payload: { ...event, rateLimitRetryCount: 1 },
        },
      ],
      delayMs: 61_000,
    });
  });

  it('stops waiting for a rate limit that never resets and lets the queue decide', async () => {
    mocks.getUnipileChat.mockRejectedValue(
      new UnipileRateLimitError('Retry in 60 seconds.', 61),
    );

    await expect(
      messengerHandleWebhookEventHandler({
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

  it('gives Unipile no longer than the job has left to return the chat', async () => {
    vi.useFakeTimers({ now: 0 });

    await messengerHandleWebhookEventHandler(
      buildMessageEvent({
        sender_id: DAPHNE.id,
        sender: DAPHNE,
        is_sender: false,
      }),
    );

    expect(mocks.getUnipileChat).toHaveBeenCalledWith(
      expect.objectContaining({ deadlineAtMs: 20_000 }),
    );

    vi.useRealTimers();
  });

  it('fails without a retry on an error another attempt would not fix', async () => {
    mocks.getUnipileChat.mockRejectedValue(
      new UnipileRequestError('Chat not found', 404),
    );

    await expect(
      messengerHandleWebhookEventHandler(
        buildMessageEvent({
          sender_id: DAPHNE.id,
          sender: DAPHNE,
          is_sender: false,
        }),
      ),
    ).rejects.toMatchObject({ name: 'UnipileRequestError' });
  });

  it('ingests a new message of a conversation the member selected, as it arrives', async () => {
    mocks.kvGet.mockImplementation(async (key: string) =>
      key === 'messenger-settings:connection-id'
        ? {
            importPolicy: 'SELECTED',
            selectedChats: [{ id: 'chat-1', name: 'Daphné Müller' }],
          }
        : null,
    );

    await expect(
      messengerHandleWebhookEventHandler(
        buildMessageEvent({
          sender_id: DAPHNE.id,
          sender: DAPHNE,
          is_sender: false,
        }),
      ),
    ).resolves.toEqual({ handled: true });
    expect(mocks.ingestMessages).toHaveBeenCalledOnce();
  });

  it('imports a message whose webhook chat id differs from the selected chat into the selected thread', async () => {
    mocks.kvGet.mockImplementation(async (key: string) =>
      key === 'messenger-settings:connection-id'
        ? {
            importPolicy: 'SELECTED',
            selectedChats: [{ id: 'chat-2', name: 'Daphné Müller' }],
          }
        : null,
    );
    mocks.listUnipileUserChatIds.mockResolvedValue(['chat-3', 'chat-2']);

    await messengerHandleWebhookEventHandler(
      buildMessageEvent({
        sender_id: DAPHNE.id,
        sender: DAPHNE,
        is_sender: false,
      }),
    );

    expect(mocks.listUnipileUserChatIds).toHaveBeenCalledWith(
      expect.objectContaining({ accountId: 'acc_1', userId: DAPHNE.id }),
    );
    expect(mocks.ingestMessages).toHaveBeenCalledWith(
      expect.objectContaining({
        messages: [expect.objectContaining({ threadExternalId: 'chat-2' })],
      }),
    );
  });

  it('leaves out a message of a conversation the member did not select', async () => {
    mocks.kvGet.mockImplementation(async (key: string) =>
      key === 'messenger-settings:connection-id'
        ? {
            importPolicy: 'SELECTED',
            selectedChats: [{ id: 'chat-2', name: 'chat-2' }],
          }
        : null,
    );

    await expect(
      messengerHandleWebhookEventHandler(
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
    expect(mocks.ingestMessages).not.toHaveBeenCalled();
  });

  it.each([
    {
      case: 'a run that listed its conversations before',
      historyImport: {
        status: 'COMPLETED',
        listingStartedAt: '2026-10-29T07:40:00.000Z',
      },
    },
    {
      case: 'a later run that was saved but never queued',
      historyImport: {
        status: 'FAILED',
        startedAt: '2026-10-29T07:50:00.000Z',
      },
    },
    { case: 'no run', historyImport: null },
  ])(
    'imports the history again once Messenger has handed it over, with $case',
    async ({ historyImport }) => {
      mocks.refreshMessengerHistoryImportState.mockResolvedValue(historyImport);

      await expect(
        messengerHandleWebhookEventHandler(INITIAL_SYNC_COMPLETED_EVENT),
      ).resolves.toEqual({ handled: true });
      expect(
        mocks.restartMessengerHistoryImport,
      ).toHaveBeenCalledExactlyOnceWith({
        connectedAccountId: 'connection-id',
        settings: expect.objectContaining({ importPolicy: 'ALL' }),
      });
    },
  );

  it('keeps a run that listed its conversations after Messenger handed the history over', async () => {
    mocks.refreshMessengerHistoryImportState.mockResolvedValue({
      status: 'IMPORTING',
      startedAt: '2026-10-29T07:40:00.000Z',
      listingStartedAt: '2026-10-29T07:44:20.000Z',
    });

    await expect(
      messengerHandleWebhookEventHandler(INITIAL_SYNC_COMPLETED_EVENT),
    ).resolves.toEqual({
      handled: false,
      reason: 'History already listed after the initial sync',
    });
    expect(mocks.restartMessengerHistoryImport).not.toHaveBeenCalled();
  });

  it('ignores events of accounts no connection owns', async () => {
    mocks.listConnections.mockResolvedValue([]);

    await expect(
      messengerHandleWebhookEventHandler(
        buildMessageEvent({ sender_id: DAPHNE.id, is_sender: false }),
      ),
    ).resolves.toEqual({ handled: false, reason: 'Unknown Messenger account' });
    expect(mocks.ingestMessages).not.toHaveBeenCalled();
  });

  describe('account status', () => {
    const buildAccountStatusEvent = (
      type: 'account.status.disconnected' | 'account.status.errored',
    ): UnipileWebhookEvent => ({
      id: 'evt_status',
      created_at: '2026-10-29T07:44:08.382Z',
      account_id: 'acc_1',
      account_provider: 'facebook',
      type,
      payload: {},
    });

    it('asks the member to reconnect when the account is signed out', async () => {
      await expect(
        messengerHandleWebhookEventHandler(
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
        messengerHandleWebhookEventHandler(
          buildAccountStatusEvent('account.status.errored'),
        ),
      ).resolves.toEqual({ handled: false, reason: 'Transient account error' });
      expect(mocks.reportConnectionAuthFailure).not.toHaveBeenCalled();
    });
  });

  describe('workflow triggers', () => {
    const INGESTED_MESSAGE = {
      externalId: 'message-1',
      messageId: 'message-id',
      messageThreadId: 'thread-id',
      hasAttachments: false,
    };

    const READ_RECEIPT_EVENT: UnipileWebhookEvent = {
      id: 'evt_3',
      created_at: '2026-10-29T07:45:00.000Z',
      account_id: 'acc_1',
      account_provider: 'facebook',
      type: 'message.receipt.read',
      payload: {
        chat_id: 'chat-1',
        message_id: 'message-1',
        user_id: DAPHNE.id,
        timestamp: '2026-10-29T07:45:00.000Z',
      },
    };

    const DAPHNE_PEOPLE_QUERY_RESULT = {
      people: {
        edges: [
          {
            node: {
              id: 'daphne-person-id',
              messengerProfile: { primaryLinkUrl: DAPHNE_HANDLE },
            },
          },
        ],
      },
    };

    const buildAssociationEdges = ({
      direction,
      messageId,
      messageThreadId,
    }: {
      direction: 'INCOMING' | 'OUTGOING' | null;
      messageId: string;
      messageThreadId: string;
    }) => {
      if (isNull(direction)) {
        return [];
      }

      return [{ node: { direction, messageId, message: { messageThreadId } } }];
    };

    const mockTwentyQueries = ({
      direction,
      messageId = INGESTED_MESSAGE.messageId,
      messageThreadId = INGESTED_MESSAGE.messageThreadId,
    }: {
      direction: 'INCOMING' | 'OUTGOING' | null;
      messageId?: string;
      messageThreadId?: string;
    }) =>
      mocks.query.mockImplementation(async (query: Record<string, unknown>) => {
        if (!('messageChannelMessageAssociations' in query)) {
          return DAPHNE_PEOPLE_QUERY_RESULT;
        }

        return {
          messageChannelMessageAssociations: {
            edges: buildAssociationEdges({
              direction,
              messageId,
              messageThreadId,
            }),
          },
        };
      });

    beforeEach(() => {
      mocks.ingestMessages.mockResolvedValue([INGESTED_MESSAGE]);
    });

    // Mirrors EVENT_OCCURRENCE_ID_PATTERN, which the server enforces on emitted ids
    const EVENT_OCCURRENCE_ID_PATTERN = /^[\w.-]{1,128}$/;

    it('emits occurrence ids the server accepts for real Twenty and Messenger ids', async () => {
      const uuid = '067b3b79-0cdc-4ee7-a26c-c136a099a448';

      mocks.listConnections.mockResolvedValue([
        { id: uuid, externalAccountId: 'acc_1' },
      ]);
      mocks.kvGet.mockImplementation(async (key: string) =>
        key === `messenger-settings:${uuid}` ? { importPolicy: 'ALL' } : null,
      );
      mocks.ingestMessages.mockResolvedValue([
        { ...INGESTED_MESSAGE, messageId: uuid, messageThreadId: uuid },
      ]);
      mockTwentyQueries({
        direction: 'OUTGOING',
        messageId: uuid,
        messageThreadId: uuid,
      });

      await messengerHandleWebhookEventHandler(
        buildMessageEvent({
          sender_id: DAPHNE.id,
          sender: DAPHNE,
          is_sender: false,
        }),
      );
      await messengerHandleWebhookEventHandler(READ_RECEIPT_EVENT);

      expect(mocks.emitEvent).toHaveBeenCalledTimes(2);
      mocks.emitEvent.mock.calls.forEach(([{ id }]) =>
        expect(id).toMatch(EVENT_OCCURRENCE_ID_PATTERN),
      );
    });

    it('emits Message Received for a received message', async () => {
      await messengerHandleWebhookEventHandler(
        buildMessageEvent({
          sender_id: DAPHNE.id,
          sender: DAPHNE,
          is_sender: false,
        }),
      );

      expect(mocks.emitEvent).toHaveBeenCalledExactlyOnceWith({
        eventUniversalIdentifier: 'd6991425-4143-44e8-8a4f-b150f709ca84',
        id: 'messenger-message-received.connection-id.message-id',
        properties: {
          connectedAccountId: 'connection-id',
          accountUsername: '@ada.lovelace',
          messageId: 'message-id',
          messageThreadId: 'thread-id',
          senderUsername: '@daphne.muller',
          isGroupChat: false,
          receivedAt: '2026-10-29T07:44:08.382Z',
        },
      });
    });

    it('does not emit Message Received for a message the account sent', async () => {
      await messengerHandleWebhookEventHandler(
        buildMessageEvent({ sender_id: 'me', is_sender: true }),
      );

      expect(mocks.emitEvent).not.toHaveBeenCalled();
    });

    it('fails the job so it is retried when the trigger cannot be emitted', async () => {
      mocks.emitEvent.mockRejectedValueOnce(new Error('down'));

      await expect(
        messengerHandleWebhookEventHandler(
          buildMessageEvent({
            sender_id: DAPHNE.id,
            sender: DAPHNE,
            is_sender: false,
          }),
        ),
      ).rejects.toMatchObject({ name: 'RetryableLogicFunctionError' });
    });

    it('emits Message Read with the reader for a read receipt of a sent message', async () => {
      mockTwentyQueries({ direction: 'OUTGOING' });

      await expect(
        messengerHandleWebhookEventHandler(READ_RECEIPT_EVENT),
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
      expect(mocks.ingestMessages).not.toHaveBeenCalled();
      expect(mocks.emitEvent).toHaveBeenCalledExactlyOnceWith({
        eventUniversalIdentifier: '1531e712-7c6c-4290-b65d-12a99b77a60a',
        id: `messenger-message-read.${createHash('sha256')
          .update(`connection-id.message-id.${DAPHNE.id}`)
          .digest('hex')}`,
        properties: {
          connectedAccountId: 'connection-id',
          accountUsername: '@ada.lovelace',
          messageId: 'message-id',
          messageThreadId: 'thread-id',
          readerPersonId: 'daphne-person-id',
          readerUsername: '@daphne.muller',
          isGroupChat: false,
          readAt: '2026-10-29T07:45:00.000Z',
        },
      });
    });

    it('ignores a read receipt of a message the account received', async () => {
      mockTwentyQueries({ direction: 'INCOMING' });

      await expect(
        messengerHandleWebhookEventHandler(READ_RECEIPT_EVENT),
      ).resolves.toEqual({
        handled: false,
        reason: 'Message was not sent by the account',
      });
      expect(mocks.emitEvent).not.toHaveBeenCalled();
    });

    it('retries a read receipt later when its message is not imported yet', async () => {
      mockTwentyQueries({ direction: null });

      await expect(
        messengerHandleWebhookEventHandler(READ_RECEIPT_EVENT),
      ).resolves.toEqual({
        handled: false,
        reason: 'Message is not in Twenty yet, retried in 60s',
      });
      expect(mocks.enqueueJobs).toHaveBeenCalledExactlyOnceWith({
        logicFunctionUniversalIdentifier: expect.any(String),
        jobs: [
          {
            jobId: 'messenger-webhook-event-evt_3-message-read-1',
            payload: { ...READ_RECEIPT_EVENT, messageReadRetryCount: 1 },
          },
        ],
        delayMs: 60_000,
      });
      expect(mocks.emitEvent).not.toHaveBeenCalled();
    });

    it('gives up on a read receipt whose message is still not imported after the last retry', async () => {
      mockTwentyQueries({ direction: null });

      await expect(
        messengerHandleWebhookEventHandler({
          ...READ_RECEIPT_EVENT,
          messageReadRetryCount: 3,
        }),
      ).resolves.toEqual({
        handled: false,
        reason: 'Message is not in Twenty',
      });
      expect(mocks.enqueueJobs).not.toHaveBeenCalled();
      expect(mocks.emitEvent).not.toHaveBeenCalled();
    });

    it('does not emit Message Read when the conversation is not imported', async () => {
      mocks.kvGet.mockImplementation(async (key: string) =>
        key === 'messenger-settings:connection-id'
          ? { importPolicy: 'SELECTED', selectedChats: [] }
          : null,
      );

      await expect(
        messengerHandleWebhookEventHandler(READ_RECEIPT_EVENT),
      ).resolves.toEqual({
        handled: false,
        reason: 'Conversation is not selected',
      });
      expect(mocks.query).not.toHaveBeenCalled();
      expect(mocks.emitEvent).not.toHaveBeenCalled();
    });
  });
});
