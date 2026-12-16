import { beforeEach, describe, expect, it, vi } from 'vitest';

import { type MessengerHistoryImportChatJob } from 'src/logic-functions/types/messenger-history-import-chat-job.type';

const mocks = vi.hoisted(() => ({
  enqueueJobs: vi.fn(),
  kvStore: new Map<string, unknown>(),
}));

vi.mock('twenty-sdk/logic-function', () => ({
  enqueueJobs: mocks.enqueueJobs,
  kv: {
    get: async (key: string) => mocks.kvStore.get(key) ?? null,
    set: async (key: string, value: unknown) => {
      mocks.kvStore.set(key, value);
    },
  },
}));

const { recordMessengerHistoryImportChatJobFailure } =
  await import('src/logic-functions/utils/record-messenger-history-import-chat-job-failure.util');

const CHAT_KEY = 'messenger-history-import-chat:connection-id:run-1:chat-1';
const NEXT_CHAT_KEY =
  'messenger-history-import-chat:connection-id:run-1:chat-2';

const CHAT = {
  id: 'chat-1',
  name: 'Ada Lovelace',
  is_group: false,
  is_1to1: true,
  user: { id: 'user-1', display_name: 'Ada Lovelace' },
};

const JOB: MessengerHistoryImportChatJob = {
  kind: 'CONTACTS',
  payload: { connectedAccountId: 'connection-id', runId: 'run-1', chat: CHAT },
};

describe('recordMessengerHistoryImportChatJobFailure', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.kvStore.clear();
    mocks.kvStore.set('messenger-history-import:connection-id', {
      runId: 'run-1',
      status: 'IMPORTING',
    });
    mocks.kvStore.set('messenger-history-import-planning:connection-id:run-1', {
      chatIds: ['chat-1', 'chat-2'],
    });
    mocks.kvStore.set(NEXT_CHAT_KEY, {
      status: 'PENDING',
      chat: { ...CHAT, id: 'chat-2' },
    });
  });

  it('should fail the conversation and move on to the next one when its contacts job died', async () => {
    mocks.kvStore.set(CHAT_KEY, { status: 'IMPORTING', job: JOB });

    await recordMessengerHistoryImportChatJobFailure({
      job: JOB,
      message: 'Function timed out',
    });

    expect(mocks.kvStore.get(CHAT_KEY)).toEqual({
      status: 'FAILED',
      error: { code: 'UNKNOWN', message: 'Function timed out' },
    });
    expect(mocks.kvStore.get(NEXT_CHAT_KEY)).toMatchObject({
      status: 'IMPORTING',
      job: { kind: 'CONTACTS' },
    });
    expect(mocks.enqueueJobs).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        jobs: [
          expect.objectContaining({
            payload: {
              connectedAccountId: 'connection-id',
              runId: 'run-1',
              chat: { ...CHAT, id: 'chat-2' },
            },
          }),
        ],
      }),
    );
  });

  it('should leave a conversation its handler already settled', async () => {
    const settledProgress = {
      status: 'FAILED',
      error: { code: 'UNREACHABLE', message: 'fetch failed' },
    };

    mocks.kvStore.set(CHAT_KEY, settledProgress);

    await recordMessengerHistoryImportChatJobFailure({
      job: JOB,
      message: 'fetch failed',
    });

    expect(mocks.kvStore.get(CHAT_KEY)).toEqual(settledProgress);
    expect(mocks.enqueueJobs).not.toHaveBeenCalled();
  });

  it('should leave a conversation a later job took over', async () => {
    const laterProgress = {
      status: 'IMPORTING',
      job: { ...JOB, payload: { ...JOB.payload, attempt: 1 } },
    };

    mocks.kvStore.set(CHAT_KEY, laterProgress);

    await recordMessengerHistoryImportChatJobFailure({
      job: JOB,
      message: 'Function timed out',
    });

    expect(mocks.kvStore.get(CHAT_KEY)).toEqual(laterProgress);
    expect(mocks.enqueueJobs).not.toHaveBeenCalled();
  });
});
