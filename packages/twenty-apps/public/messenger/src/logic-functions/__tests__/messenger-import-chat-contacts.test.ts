import { beforeEach, describe, expect, it, vi } from 'vitest';

import { type MessengerHistoryImportState } from 'src/types/messenger-history-import-state.type';
import { getMessengerChatJobIdSegment } from 'src/logic-functions/utils/get-messenger-history-import-job-id.util';

const mocks = vi.hoisted(() => ({
  getConnection: vi.fn(),
  listMessageChannels: vi.fn(),
  enqueueJobs: vi.fn(),
  kvStore: new Map<string, unknown>(),
  getUnipileChatIfExists: vi.fn(),
  listUnipileChatMessagesPage: vi.fn(),
  resolveMessengerChatPersons: vi.fn(),
  setMessengerChatPersonAvatars: vi.fn(),
  importMessengerChatMessagesPage: vi.fn(),
}));

vi.mock('twenty-sdk/define', () => ({
  defineLogicFunction: (config: unknown) => config,
}));

vi.mock('twenty-sdk/logic-function', () => ({
  AppConnectionAuthFailedError: class extends Error {},
  RetryableLogicFunctionError: class RetryableLogicFunctionError extends Error {},
  getConnection: mocks.getConnection,
  listMessageChannels: mocks.listMessageChannels,
  enqueueJobs: mocks.enqueueJobs,
  kv: {
    get: async (key: string) => mocks.kvStore.get(key) ?? null,
    set: async (key: string, value: unknown) => {
      mocks.kvStore.set(key, value);
    },
  },
}));

vi.mock('src/unipile/utils/get-unipile-chat-if-exists.util', () => ({
  getUnipileChatIfExists: mocks.getUnipileChatIfExists,
}));

vi.mock('src/unipile/utils/list-unipile-chat-messages-page.util', () => ({
  listUnipileChatMessagesPage: mocks.listUnipileChatMessagesPage,
}));

vi.mock(
  'src/logic-functions/utils/resolve-messenger-chat-persons.util',
  () => ({
    resolveMessengerChatPersons: mocks.resolveMessengerChatPersons,
  }),
);

vi.mock(
  'src/logic-functions/utils/set-messenger-chat-person-avatars.util',
  () => ({
    setMessengerChatPersonAvatars: mocks.setMessengerChatPersonAvatars,
  }),
);

vi.mock(
  'src/logic-functions/utils/import-messenger-chat-messages-page.util',
  () => ({
    importMessengerChatMessagesPage: mocks.importMessengerChatMessagesPage,
  }),
);

const { UnipileRateLimitError } =
  await import('src/unipile/utils/request-unipile.util');

const { messengerImportChatContactsHandler } =
  await import('src/logic-functions/messenger-import-chat-contacts');

const STATE_KEY = 'messenger-history-import:connection-id';
const CHAT_KEY = 'messenger-history-import-chat:connection-id:run-1:chat-1';
const NEXT_CHAT_KEY =
  'messenger-history-import-chat:connection-id:run-1:chat-2';
const PLANNING_KEY = 'messenger-history-import-planning:connection-id:run-1';

const RUNNING_STATE: MessengerHistoryImportState = {
  runId: 'run-1',
  importPolicy: 'ALL',
  conversationLimit: 50,
  status: 'IMPORTING',
  importedConversationCount: 0,
  processedConversationCount: 0,
  startedAt: '2026-10-30T00:00:00.000Z',
};

const ADA = {
  id: '17841400000000001',
  display_name: 'Ada Lovelace',
  public_identifier: 'ada.lovelace',
};

const ADA_HANDLE = 'https://www.facebook.com/ada.lovelace';

const ADA_COUNTERPART = { user: ADA, handle: ADA_HANDLE };

const CHAT = {
  id: 'chat-1',
  name: 'Ada Lovelace',
  is_group: false,
  is_1to1: true,
  user: ADA,
};

const PAYLOAD = {
  connectedAccountId: 'connection-id',
  runId: 'run-1',
  chat: CHAT,
};

const getEnqueueInputs = () =>
  mocks.enqueueJobs.mock.calls.map(([input]) => input);

describe('messengerImportChatContactsHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useRealTimers();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    mocks.kvStore.clear();
    mocks.kvStore.set('messenger-settings:connection-id', {
      importPolicy: 'CONTACTS_ONLY',
    });
    mocks.kvStore.set(STATE_KEY, RUNNING_STATE);
    mocks.kvStore.set(PLANNING_KEY, { chatIds: ['chat-1', 'chat-2'] });
    mocks.kvStore.set(NEXT_CHAT_KEY, {
      status: 'PENDING',
      chat: { ...CHAT, id: 'chat-2' },
    });
    mocks.getConnection.mockResolvedValue({ externalAccountId: 'acc_1' });
    mocks.listMessageChannels.mockResolvedValue([
      { id: 'channel-id', handle: 'https://www.facebook.com/member' },
    ]);
    mocks.resolveMessengerChatPersons.mockResolvedValue({
      personIdByHandle: new Map([[ADA_HANDLE, 'person-ada']]),
      matchedPersonCount: 0,
      createdPersonCount: 1,
    });
    mocks.importMessengerChatMessagesPage.mockResolvedValue({
      status: 'CONTINUED',
    });
  });

  it('imports the latest messages of the conversation before moving on to the next one', async () => {
    await expect(messengerImportChatContactsHandler(PAYLOAD)).resolves.toEqual({
      status: 'CONTINUED',
    });

    expect(mocks.importMessengerChatMessagesPage).toHaveBeenCalledWith({
      payload: {
        ...PAYLOAD,
        counterparts: [ADA_COUNTERPART],
        personIdByHandle: { [ADA_HANDLE]: 'person-ada' },
        pageIndex: 0,
      },
      attachmentDeadlineAtMs: expect.any(Number),
    });
    expect(
      getEnqueueInputs().flatMap((input) =>
        input.jobs.map((job: { jobId: string }) => job.jobId),
      ),
    ).toEqual([
      `messenger-history-contacts-run-1-${getMessengerChatJobIdSegment('chat-2')}-0`,
    ]);
    expect(
      mocks.importMessengerChatMessagesPage.mock.invocationCallOrder[0],
    ).toBeLessThan(mocks.enqueueJobs.mock.invocationCallOrder[0]);
    expect(mocks.setMessengerChatPersonAvatars).toHaveBeenCalledWith(
      expect.objectContaining({ counterparts: [ADA_COUNTERPART] }),
    );
  });

  it('imports no message when the conversation is deselected while its avatars download', async () => {
    mocks.setMessengerChatPersonAvatars.mockImplementationOnce(async () => {
      mocks.kvStore.set(STATE_KEY, { ...RUNNING_STATE, runId: 'run-2' });
    });

    await expect(messengerImportChatContactsHandler(PAYLOAD)).resolves.toEqual({
      status: 'CANCELLED',
    });
    expect(mocks.importMessengerChatMessagesPage).not.toHaveBeenCalled();
    expect(mocks.enqueueJobs).not.toHaveBeenCalled();
  });

  it('skips the conversation when its import policy needs a contact and nobody matches', async () => {
    mocks.resolveMessengerChatPersons.mockResolvedValue(undefined);

    await expect(messengerImportChatContactsHandler(PAYLOAD)).resolves.toEqual({
      status: 'SKIPPED',
    });
    expect(
      getEnqueueInputs().flatMap((input) =>
        input.jobs.map((job: { jobId: string }) => job.jobId),
      ),
    ).toEqual([
      `messenger-history-contacts-run-1-${getMessengerChatJobIdSegment('chat-2')}-0`,
    ]);
    expect(mocks.kvStore.get(CHAT_KEY)).toEqual({ status: 'SKIPPED' });
    expect(mocks.kvStore.get(NEXT_CHAT_KEY)).toEqual(
      expect.objectContaining({ status: 'IMPORTING' }),
    );
  });

  it('imports a selected conversation with nobody in Twenty when contact creation is off', async () => {
    mocks.kvStore.set('messenger-settings:connection-id', {
      importPolicy: 'SELECTED',
      selectedChats: [{ id: 'chat-1', name: 'Ada Lovelace' }],
      contactAutoCreationPolicy: 'NONE',
    });
    mocks.resolveMessengerChatPersons.mockResolvedValue({
      personIdByHandle: new Map(),
      matchedPersonCount: 0,
      createdPersonCount: 0,
    });

    await expect(messengerImportChatContactsHandler(PAYLOAD)).resolves.toEqual({
      status: 'CONTINUED',
    });
    expect(mocks.importMessengerChatMessagesPage).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: expect.objectContaining({ personIdByHandle: {} }),
      }),
    );
  });

  it('skips a conversation the member did not select without calling Messenger', async () => {
    mocks.kvStore.set('messenger-settings:connection-id', {
      importPolicy: 'SELECTED',
      selectedChats: [{ id: 'chat-other', name: 'Other' }],
    });

    await expect(messengerImportChatContactsHandler(PAYLOAD)).resolves.toEqual({
      status: 'SKIPPED',
    });
    expect(mocks.resolveMessengerChatPersons).not.toHaveBeenCalled();
    expect(mocks.getUnipileChatIfExists).not.toHaveBeenCalled();
  });

  it('reads the latest messages only when it must know whether the member wrote', async () => {
    mocks.listUnipileChatMessagesPage.mockResolvedValue({
      items: [
        {
          id: 'message-1',
          chat_id: 'chat-1',
          is_sender: true,
          text: 'Hello',
          timestamp: '2026-01-01T00:00:00.000Z',
        },
      ],
    });

    await messengerImportChatContactsHandler(PAYLOAD);

    expect(mocks.listUnipileChatMessagesPage).not.toHaveBeenCalled();

    const [{ hasUserSentMessage }] =
      mocks.resolveMessengerChatPersons.mock.calls[0];

    await expect(hasUserSentMessage()).resolves.toBe(true);
    expect(mocks.listUnipileChatMessagesPage).toHaveBeenCalledWith({
      accountId: 'acc_1',
      chatId: 'chat-1',
    });
  });

  it('looks past a page of replies for an earlier message the member sent', async () => {
    const receivedPage = Array.from({ length: 20 }, (_, index) => ({
      id: `received-${index}`,
      chat_id: 'chat-1',
      sender_id: ADA.id,
      sender: ADA,
      is_sender: false,
      timestamp: '2026-01-02T00:00:00.000Z',
    }));

    mocks.listUnipileChatMessagesPage
      .mockResolvedValueOnce({ items: receivedPage, nextCursor: 'page-2' })
      .mockResolvedValueOnce({
        items: [
          {
            id: 'sent-1',
            chat_id: 'chat-1',
            is_sender: true,
            text: 'Hello',
            timestamp: '2026-01-01T00:00:00.000Z',
          },
        ],
      });

    await messengerImportChatContactsHandler(PAYLOAD);

    const [{ hasUserSentMessage }] =
      mocks.resolveMessengerChatPersons.mock.calls[0];

    await expect(hasUserSentMessage()).resolves.toBe(true);
    expect(mocks.listUnipileChatMessagesPage).toHaveBeenLastCalledWith(
      expect.objectContaining({ cursor: 'page-2' }),
    );
  });

  it.each([
    ['an event', { id: 'message-1', is_sender: true, is_event: true }],
    [
      'a deleted message',
      { id: 'message-1', is_sender: true, is_deleted: true },
    ],
  ])('does not count %s as a message the member sent', async (_, message) => {
    mocks.listUnipileChatMessagesPage.mockResolvedValue({ items: [message] });

    await messengerImportChatContactsHandler(PAYLOAD);

    const [{ hasUserSentMessage }] =
      mocks.resolveMessengerChatPersons.mock.calls[0];

    await expect(hasUserSentMessage()).resolves.toBe(false);
  });

  it('skips a conversation where no participant shows a username', async () => {
    await expect(
      messengerImportChatContactsHandler({
        ...PAYLOAD,
        chat: {
          ...CHAT,
          user: { id: '17841400000000009', display_name: 'Hidden username' },
        },
      }),
    ).resolves.toEqual({ status: 'SKIPPED' });
    expect(mocks.resolveMessengerChatPersons).not.toHaveBeenCalled();
  });

  it('fetches a listed conversation that came without its participants', async () => {
    mocks.getUnipileChatIfExists.mockResolvedValueOnce(CHAT);

    await messengerImportChatContactsHandler({
      ...PAYLOAD,
      chat: { ...CHAT, user: undefined },
    });

    expect(mocks.resolveMessengerChatPersons).toHaveBeenCalledWith(
      expect.objectContaining({ counterparts: [ADA_COUNTERPART] }),
    );
  });

  it('skips a conversation that no longer exists', async () => {
    mocks.getUnipileChatIfExists.mockResolvedValueOnce(undefined);

    await expect(
      messengerImportChatContactsHandler({
        ...PAYLOAD,
        chat: { ...CHAT, user: undefined },
      }),
    ).resolves.toEqual({ status: 'SKIPPED' });
    expect(mocks.kvStore.get(CHAT_KEY)).toEqual({ status: 'SKIPPED' });
  });

  it('waits for the Unipile rate limit to reset', async () => {
    vi.useFakeTimers({ now: Date.UTC(2026, 0, 1) });
    mocks.resolveMessengerChatPersons.mockRejectedValue(
      new UnipileRateLimitError('Too many requests', 3600),
    );

    await expect(messengerImportChatContactsHandler(PAYLOAD)).resolves.toEqual({
      status: 'PAUSED',
    });

    const [enqueueInput] = getEnqueueInputs();

    expect(getEnqueueInputs()).toHaveLength(1);
    expect(enqueueInput.delayMs).toBe(3_600_000);
    expect(enqueueInput.limiter).toBeUndefined();
    expect(enqueueInput.jobs[0].jobId).toBe(
      `messenger-history-contacts-run-1-${getMessengerChatJobIdSegment('chat-1')}-1`,
    );
    expect(mocks.kvStore.get(CHAT_KEY)).toEqual(
      expect.objectContaining({
        status: 'IMPORTING',
        resumeAt: '2026-01-01T01:00:00.000Z',
      }),
    );
  });

  it('marks the conversation as failed on an error Twenty will not retry', async () => {
    mocks.resolveMessengerChatPersons.mockRejectedValue(new Error('Boom'));

    await expect(
      messengerImportChatContactsHandler(PAYLOAD, {
        retryCount: 3,
        maxRetries: 3,
      }),
    ).rejects.toThrow('Boom');
    expect(mocks.kvStore.get(CHAT_KEY)).toEqual({
      status: 'FAILED',
      error: { code: 'UNKNOWN', message: 'Boom' },
    });
    expect(mocks.kvStore.get(NEXT_CHAT_KEY)).toEqual(
      expect.objectContaining({ status: 'IMPORTING' }),
    );
  });

  it('does not hand over a second time when a retry runs after the next conversation was started', async () => {
    mocks.kvStore.set(PLANNING_KEY, {
      chatIds: ['chat-1', 'chat-2', 'chat-3'],
    });
    mocks.kvStore.set(NEXT_CHAT_KEY, {
      status: 'IMPORTING',
      job: {
        kind: 'CONTACTS',
        payload: { ...PAYLOAD, chat: { ...CHAT, id: 'chat-2' } },
      },
    });
    mocks.kvStore.set(
      'messenger-history-import-chat:connection-id:run-1:chat-3',
      { status: 'PENDING', chat: { ...CHAT, id: 'chat-3' } },
    );

    await messengerImportChatContactsHandler(PAYLOAD);

    expect(
      getEnqueueInputs().flatMap((input) =>
        input.jobs.map((job: { jobId: string }) => job.jobId),
      ),
    ).toEqual([]);
    expect(mocks.importMessengerChatMessagesPage).toHaveBeenCalledOnce();
    expect(
      mocks.kvStore.get(
        'messenger-history-import-chat:connection-id:run-1:chat-3',
      ),
    ).toEqual(expect.objectContaining({ status: 'PENDING' }));
  });

  it('does nothing once the run is cancelled', async () => {
    mocks.kvStore.set(STATE_KEY, { ...RUNNING_STATE, status: 'CANCELLED' });

    await expect(messengerImportChatContactsHandler(PAYLOAD)).resolves.toEqual({
      status: 'CANCELLED',
    });
    expect(mocks.resolveMessengerChatPersons).not.toHaveBeenCalled();
  });
});
