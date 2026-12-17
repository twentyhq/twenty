import { beforeEach, describe, expect, it, vi } from 'vitest';

import { type MessengerHistoryImportChatJob } from 'src/logic-functions/types/messenger-history-import-chat-job.type';
import { type MessengerHistoryImportChatProgress } from 'src/logic-functions/types/messenger-history-import-chat-progress.type';
import { type MessengerHistoryImportState } from 'src/types/messenger-history-import-state.type';
import { type UnipileChat } from 'src/unipile/types/unipile-chat.type';
import { getMessengerChatJobIdSegment } from 'src/logic-functions/utils/get-messenger-history-import-job-id.util';

const mocks = vi.hoisted(() => ({
  getJobs: vi.fn(),
  enqueueJobs: vi.fn(),
  kvStore: new Map<string, unknown>(),
}));

vi.mock('twenty-sdk/logic-function', () => ({
  getJobs: mocks.getJobs,
  enqueueJobs: mocks.enqueueJobs,
  kv: {
    get: async (key: string) => mocks.kvStore.get(key) ?? null,
    set: async (key: string, value: unknown) => {
      mocks.kvStore.set(key, value);
    },
    delete: async (key: string) => mocks.kvStore.delete(key),
  },
}));

const { refreshMessengerHistoryImportState } =
  await import('src/logic-functions/utils/refresh-messenger-history-import-state.util');

const STATE_KEY = 'messenger-history-import:connection-id';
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

const FINISHED_CHATS_KEY =
  'messenger-history-import-finished-chats:connection-id:run-1';

const getChatKey = (chatId: string) =>
  `messenger-history-import-chat:connection-id:run-1:${chatId}`;

const buildChat = (chatId: string): UnipileChat => ({
  id: chatId,
  name: chatId,
  is_group: false,
  is_1to1: true,
});

const buildContactsJob = ({
  chatId,
  attempt,
}: {
  chatId: string;
  attempt?: number;
}): MessengerHistoryImportChatJob => ({
  kind: 'CONTACTS',
  payload: {
    connectedAccountId: 'connection-id',
    runId: 'run-1',
    chat: buildChat(chatId),
    attempt,
  },
});

const setChats = (
  progressByChatId: Record<string, MessengerHistoryImportChatProgress>,
) => {
  mocks.kvStore.set(PLANNING_KEY, {
    chatIds: Object.keys(progressByChatId),
    planJobId: 'messenger-history-plan-run-1-0',
  });
  Object.entries(progressByChatId).forEach(([chatId, progress]) =>
    mocks.kvStore.set(getChatKey(chatId), progress),
  );
};

const mockJobStates = (states: Record<string, string>) =>
  mocks.getJobs.mockImplementation(async (jobIds: string[]) =>
    jobIds
      .filter((jobId) => jobId in states)
      .map((jobId) => ({
        jobId,
        state: states[jobId],
        failedReason: states[jobId] === 'FAILED' ? 'Boom' : null,
      })),
  );

describe('refreshMessengerHistoryImportState', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useRealTimers();
    mocks.kvStore.clear();
    mocks.kvStore.set(STATE_KEY, RUNNING_STATE);
    mockJobStates({
      'messenger-history-plan-run-1-0': 'ACTIVE',
      [`messenger-history-contacts-run-1-${getMessengerChatJobIdSegment('chat-3')}-0`]:
        'WAITING',
    });
  });

  it('shows a run still listing its conversations', async () => {
    mocks.kvStore.set(PLANNING_KEY, {
      planJobId: 'messenger-history-plan-run-1-0',
    });

    await expect(
      refreshMessengerHistoryImportState('connection-id'),
    ).resolves.toEqual({ ...RUNNING_STATE, resumeAt: undefined });
  });

  it('fails the run when its listing job is gone', async () => {
    mocks.kvStore.set(PLANNING_KEY, {
      planJobId: 'messenger-history-plan-run-1-0',
    });
    mockJobStates({});

    await expect(
      refreshMessengerHistoryImportState('connection-id'),
    ).resolves.toEqual(
      expect.objectContaining({
        status: 'FAILED',
        error: expect.objectContaining({ code: 'STALLED' }),
      }),
    );
  });

  it('leaves a run that was just saved the time to queue its planner', async () => {
    const startedState = {
      ...RUNNING_STATE,
      startedAt: new Date().toISOString(),
    };

    mocks.kvStore.set(STATE_KEY, startedState);
    mockJobStates({});

    await expect(
      refreshMessengerHistoryImportState('connection-id'),
    ).resolves.toEqual(expect.objectContaining({ status: 'IMPORTING' }));
    expect(mocks.kvStore.get(STATE_KEY)).toEqual(startedState);
  });

  it('fails a run whose planner finished without listing its conversations', async () => {
    mocks.kvStore.set(PLANNING_KEY, {
      planJobId: 'messenger-history-plan-run-1-0',
    });
    mockJobStates({ 'messenger-history-plan-run-1-0': 'COMPLETED' });

    await expect(
      refreshMessengerHistoryImportState('connection-id'),
    ).resolves.toEqual(
      expect.objectContaining({
        status: 'FAILED',
        error: expect.objectContaining({ code: 'STALLED' }),
      }),
    );
  });

  it('does not count conversations still waiting for their contacts', async () => {
    setChats({
      'chat-1': { status: 'IMPORTED' },
      'chat-3': {
        status: 'IMPORTING',
        job: buildContactsJob({ chatId: 'chat-3' }),
      },
      'chat-4': { status: 'PENDING', chat: buildChat('chat-4') },
    });

    await expect(
      refreshMessengerHistoryImportState('connection-id'),
    ).resolves.toEqual(
      expect.objectContaining({
        status: 'IMPORTING',
        processedConversationCount: 1,
        totalConversationCount: 3,
      }),
    );
    expect(mocks.enqueueJobs).not.toHaveBeenCalled();
  });

  it('restarts the contacts with the next waiting conversation once no contact job is left', async () => {
    mockJobStates({
      [`messenger-history-contacts-run-1-${getMessengerChatJobIdSegment('chat-1')}-0`]:
        'FAILED',
    });
    setChats({
      'chat-1': {
        status: 'IMPORTING',
        job: buildContactsJob({ chatId: 'chat-1' }),
      },
      'chat-2': { status: 'PENDING', chat: buildChat('chat-2') },
      'chat-3': { status: 'PENDING', chat: buildChat('chat-3') },
    });

    await refreshMessengerHistoryImportState('connection-id');

    expect(mocks.enqueueJobs).toHaveBeenCalledTimes(1);
    expect(mocks.enqueueJobs).toHaveBeenCalledWith(
      expect.objectContaining({
        jobs: [
          expect.objectContaining({
            jobId: `messenger-history-contacts-run-1-${getMessengerChatJobIdSegment('chat-2')}-0`,
          }),
        ],
      }),
    );
  });

  it('counts the conversations each job finished', async () => {
    setChats({
      'chat-1': { status: 'IMPORTED' },
      'chat-2': { status: 'SKIPPED' },
      'chat-3': {
        status: 'IMPORTING',
        job: buildContactsJob({ chatId: 'chat-3' }),
      },
    });

    await expect(
      refreshMessengerHistoryImportState('connection-id'),
    ).resolves.toEqual({
      ...RUNNING_STATE,
      importedConversationCount: 1,
      processedConversationCount: 2,
      totalConversationCount: 3,
      resumeAt: undefined,
    });
    expect(mocks.enqueueJobs).not.toHaveBeenCalled();
  });

  it('shows when the import resumes once every pending conversation waits for a limit', async () => {
    vi.useFakeTimers({ now: Date.UTC(2026, 0, 1) });
    mockJobStates({
      [`messenger-history-contacts-run-1-${getMessengerChatJobIdSegment('chat-1')}-1`]:
        'DELAYED',
      [`messenger-history-contacts-run-1-${getMessengerChatJobIdSegment('chat-2')}-1`]:
        'DELAYED',
    });
    setChats({
      'chat-1': {
        status: 'IMPORTING',
        job: buildContactsJob({ chatId: 'chat-1', attempt: 1 }),
        resumeAt: '2026-01-01T02:00:00.000Z',
      },
      'chat-2': {
        status: 'IMPORTING',
        job: buildContactsJob({ chatId: 'chat-2', attempt: 1 }),
        resumeAt: '2026-01-01T01:00:00.000Z',
      },
    });

    await expect(
      refreshMessengerHistoryImportState('connection-id'),
    ).resolves.toEqual(
      expect.objectContaining({ resumeAt: '2026-01-01T01:00:00.000Z' }),
    );
  });

  it('completes the run once every conversation is done and clears its data', async () => {
    setChats({
      'chat-1': { status: 'IMPORTED' },
      'chat-2': { status: 'SKIPPED' },
    });

    await expect(
      refreshMessengerHistoryImportState('connection-id'),
    ).resolves.toEqual(
      expect.objectContaining({
        status: 'COMPLETED',
        importedConversationCount: 1,
        processedConversationCount: 2,
      }),
    );
    expect(mocks.kvStore.get(STATE_KEY)).toEqual(
      expect.objectContaining({ status: 'COMPLETED' }),
    );
    expect(mocks.kvStore.has(PLANNING_KEY)).toBe(false);
    expect(mocks.kvStore.has(getChatKey('chat-1'))).toBe(false);
    expect(mocks.kvStore.has(FINISHED_CHATS_KEY)).toBe(false);
  });

  it('reports the run partially failed when some conversations could not be imported', async () => {
    setChats({
      'chat-1': { status: 'IMPORTED' },
      'chat-2': {
        status: 'FAILED',
        error: { code: 'UNKNOWN', message: 'x' },
      },
      'chat-3': { status: 'SKIPPED' },
    });

    await expect(
      refreshMessengerHistoryImportState('connection-id'),
    ).resolves.toEqual(
      expect.objectContaining({
        status: 'PARTIALLY_FAILED',
        importedConversationCount: 1,
        failedConversationCount: 1,
        processedConversationCount: 3,
        totalConversationCount: 3,
        error: { code: 'UNKNOWN', message: 'x' },
      }),
    );
    expect(mocks.kvStore.get(STATE_KEY)).toEqual(
      expect.objectContaining({ status: 'PARTIALLY_FAILED' }),
    );
  });

  it('does not read again the conversations a previous refresh saw finished', async () => {
    setChats({
      'chat-1': { status: 'IMPORTED' },
      'chat-2': { status: 'SKIPPED' },
      'chat-3': {
        status: 'IMPORTING',
        job: buildContactsJob({ chatId: 'chat-3' }),
      },
    });

    const firstState =
      await refreshMessengerHistoryImportState('connection-id');

    mocks.kvStore.delete(getChatKey('chat-1'));
    mocks.kvStore.delete(getChatKey('chat-2'));

    await expect(
      refreshMessengerHistoryImportState('connection-id'),
    ).resolves.toEqual(firstState);
    expect(firstState).toEqual(
      expect.objectContaining({
        importedConversationCount: 1,
        processedConversationCount: 2,
        totalConversationCount: 3,
      }),
    );
  });

  it('leaves no finished conversations behind for a run replaced during the refresh', async () => {
    setChats({
      'chat-1': { status: 'IMPORTED' },
      'chat-2': {
        status: 'IMPORTING',
        job: buildContactsJob({ chatId: 'chat-2' }),
      },
    });
    mocks.getJobs.mockImplementationOnce(async () => {
      mocks.kvStore.set(STATE_KEY, { ...RUNNING_STATE, runId: 'run-2' });

      return [];
    });

    await refreshMessengerHistoryImportState('connection-id');

    expect(mocks.kvStore.has(FINISHED_CHATS_KEY)).toBe(false);
  });

  it('still reads a conversation until it is finished', async () => {
    setChats({
      'chat-1': { status: 'PENDING', chat: buildChat('chat-1') },
      'chat-2': {
        status: 'IMPORTING',
        job: buildContactsJob({ chatId: 'chat-2' }),
      },
    });
    mockJobStates({
      [`messenger-history-contacts-run-1-${getMessengerChatJobIdSegment('chat-2')}-0`]:
        'ACTIVE',
    });

    await refreshMessengerHistoryImportState('connection-id');

    mocks.kvStore.set(getChatKey('chat-2'), { status: 'IMPORTED' });

    await expect(
      refreshMessengerHistoryImportState('connection-id'),
    ).resolves.toEqual(
      expect.objectContaining({
        importedConversationCount: 1,
        processedConversationCount: 1,
      }),
    );
  });

  it('keeps when the conversations were listed once the run is over', async () => {
    setChats({ 'chat-1': { status: 'IMPORTED' } });
    mocks.kvStore.set(PLANNING_KEY, {
      chatIds: ['chat-1'],
      listingStartedAt: '2026-10-30T00:01:00.000Z',
      planJobId: 'messenger-history-plan-run-1-0',
    });

    await refreshMessengerHistoryImportState('connection-id');

    expect(mocks.kvStore.get(STATE_KEY)).toEqual(
      expect.objectContaining({
        status: 'COMPLETED',
        listingStartedAt: '2026-10-30T00:01:00.000Z',
      }),
    );
  });

  it('fails the run when no conversation could be imported', async () => {
    setChats({
      'chat-1': { status: 'SKIPPED' },
      'chat-2': {
        status: 'FAILED',
        error: { code: 'UNKNOWN', message: 'x' },
      },
    });

    await expect(
      refreshMessengerHistoryImportState('connection-id'),
    ).resolves.toEqual(
      expect.objectContaining({
        status: 'FAILED',
        error: { code: 'UNKNOWN', message: 'x' },
      }),
    );
  });

  it('marks a conversation failed when its job failed', async () => {
    setChats({
      'chat-1': {
        status: 'IMPORTING',
        job: buildContactsJob({ chatId: 'chat-1' }),
      },
      'chat-2': {
        status: 'IMPORTING',
        job: buildContactsJob({ chatId: 'chat-2' }),
      },
    });
    mockJobStates({
      [`messenger-history-contacts-run-1-${getMessengerChatJobIdSegment('chat-1')}-0`]:
        'FAILED',
      [`messenger-history-contacts-run-1-${getMessengerChatJobIdSegment('chat-2')}-0`]:
        'ACTIVE',
    });

    await expect(
      refreshMessengerHistoryImportState('connection-id'),
    ).resolves.toEqual(
      expect.objectContaining({ processedConversationCount: 1 }),
    );
    expect(mocks.kvStore.get(getChatKey('chat-1'))).toEqual({
      status: 'FAILED',
      error: { code: 'UNKNOWN', message: 'Boom' },
    });
  });

  it('queues again a conversation whose job ended without finishing it', async () => {
    mockJobStates({
      [`messenger-history-contacts-run-1-${getMessengerChatJobIdSegment('chat-1')}-0`]:
        'COMPLETED',
    });
    setChats({
      'chat-1': {
        status: 'IMPORTING',
        job: buildContactsJob({ chatId: 'chat-1' }),
      },
    });

    await refreshMessengerHistoryImportState('connection-id');

    expect(mocks.enqueueJobs).toHaveBeenCalledWith(
      expect.objectContaining({
        jobs: [
          expect.objectContaining({
            jobId: `messenger-history-contacts-run-1-${getMessengerChatJobIdSegment('chat-1')}-1`,
          }),
        ],
      }),
    );
    expect(mocks.kvStore.get(getChatKey('chat-1'))).toEqual(
      expect.objectContaining({ status: 'IMPORTING', recoveryCount: 1 }),
    );
  });

  it('leaves a conversation to the failure handler of its job until that has run', async () => {
    const jobId = `messenger-history-contacts-run-1-${getMessengerChatJobIdSegment('chat-1')}-0`;
    const progress: MessengerHistoryImportChatProgress = {
      status: 'IMPORTING',
      job: buildContactsJob({ chatId: 'chat-1' }),
    };

    mockJobStates({ [jobId]: 'COMPLETED', [`${jobId}.on-failure`]: 'WAITING' });
    setChats({ 'chat-1': progress });

    await refreshMessengerHistoryImportState('connection-id');

    expect(mocks.enqueueJobs).not.toHaveBeenCalled();
    expect(mocks.kvStore.get(getChatKey('chat-1'))).toEqual(progress);

    mockJobStates({
      [jobId]: 'COMPLETED',
      [`${jobId}.on-failure`]: 'COMPLETED',
    });

    await refreshMessengerHistoryImportState('connection-id');

    expect(mocks.kvStore.get(getChatKey('chat-1'))).toEqual(
      expect.objectContaining({ status: 'IMPORTING', recoveryCount: 1 }),
    );
  });

  it('keeps what the failure handler settled while the import was being refreshed', async () => {
    const jobId = `messenger-history-contacts-run-1-${getMessengerChatJobIdSegment('chat-1')}-0`;
    const failedProgress: MessengerHistoryImportChatProgress = {
      status: 'FAILED',
      error: { code: 'UNKNOWN', message: 'Timed out' },
    };

    setChats({
      'chat-1': {
        status: 'IMPORTING',
        job: buildContactsJob({ chatId: 'chat-1' }),
      },
    });
    mocks.getJobs.mockImplementation(async (jobIds: string[]) => {
      if (jobIds.includes(`${jobId}.on-failure`)) {
        mocks.kvStore.set(getChatKey('chat-1'), failedProgress);
      }

      return jobIds.map((id) => ({ jobId: id, state: 'COMPLETED' }));
    });

    await expect(
      refreshMessengerHistoryImportState('connection-id'),
    ).resolves.toEqual(
      expect.objectContaining({
        status: 'FAILED',
        error: failedProgress.error,
      }),
    );
    expect(mocks.enqueueJobs).not.toHaveBeenCalled();
  });

  it('keeps the page a job queued while the import was being refreshed', async () => {
    const jobId = `messenger-history-contacts-run-1-${getMessengerChatJobIdSegment('chat-1')}-0`;
    const nextProgress: MessengerHistoryImportChatProgress = {
      status: 'IMPORTING',
      job: {
        kind: 'MESSAGES',
        payload: {
          connectedAccountId: 'connection-id',
          runId: 'run-1',
          chat: buildChat('chat-1'),
          counterparts: [],
          personIdByHandle: {},
          pageIndex: 0,
        },
      },
    };

    setChats({
      'chat-1': {
        status: 'IMPORTING',
        job: buildContactsJob({ chatId: 'chat-1' }),
      },
    });
    mocks.getJobs.mockImplementation(async (jobIds: string[]) => {
      if (!jobIds.includes(jobId)) {
        return [];
      }

      mocks.kvStore.set(getChatKey('chat-1'), nextProgress);

      return [{ jobId, state: 'COMPLETED' }];
    });

    await expect(
      refreshMessengerHistoryImportState('connection-id'),
    ).resolves.toEqual(expect.objectContaining({ status: 'IMPORTING' }));
    expect(mocks.enqueueJobs).not.toHaveBeenCalled();
    expect(mocks.kvStore.get(getChatKey('chat-1'))).toEqual(nextProgress);
  });

  it('does not fail a run whose planner paused while the import was being refreshed', async () => {
    mocks.kvStore.set(PLANNING_KEY, {
      planJobId: 'messenger-history-plan-run-1-0',
    });
    mocks.getJobs.mockImplementation(async () => {
      mocks.kvStore.set(PLANNING_KEY, {
        planJobId: 'messenger-history-plan-run-1-1',
      });

      return [{ jobId: 'messenger-history-plan-run-1-0', state: 'COMPLETED' }];
    });

    await expect(
      refreshMessengerHistoryImportState('connection-id'),
    ).resolves.toEqual(expect.objectContaining({ status: 'IMPORTING' }));
    expect(mocks.kvStore.get(STATE_KEY)).toEqual(RUNNING_STATE);
  });

  it('gives up on a conversation after three recoveries', async () => {
    mockJobStates({});
    setChats({
      'chat-1': {
        status: 'IMPORTING',
        job: buildContactsJob({ chatId: 'chat-1', attempt: 3 }),
        recoveryCount: 3,
      },
    });

    await refreshMessengerHistoryImportState('connection-id');

    expect(mocks.enqueueJobs).not.toHaveBeenCalled();
    expect(mocks.kvStore.get(STATE_KEY)).toEqual(
      expect.objectContaining({
        status: 'FAILED',
        error: expect.objectContaining({ code: 'STALLED' }),
      }),
    );
  });

  it('leaves a run that is no longer importing as it is', async () => {
    const cancelledState = { ...RUNNING_STATE, status: 'CANCELLED' as const };

    mocks.kvStore.set(STATE_KEY, cancelledState);

    await expect(
      refreshMessengerHistoryImportState('connection-id'),
    ).resolves.toEqual(cancelledState);
    expect(mocks.getJobs).not.toHaveBeenCalled();
  });
});
