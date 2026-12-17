import { beforeEach, describe, expect, it, vi } from 'vitest';

import { type TelegramHistoryImportState } from 'src/types/telegram-history-import-state.type';

const mocks = vi.hoisted(() => ({
  kvGet: vi.fn(),
  kvSet: vi.fn(),
}));

vi.mock('twenty-sdk/logic-function', () => ({
  kv: { get: mocks.kvGet, set: mocks.kvSet },
}));

const { restoreOverwrittenTelegramHistoryImportRun } =
  await import('src/logic-functions/utils/restore-overwritten-telegram-history-import-run.util');

const INITIAL_STATE = {
  runId: 'run-2',
  importPolicy: 'ALL' as const,
  conversationLimit: 100,
  status: 'IMPORTING' as const,
  importedConversationCount: 0,
  processedConversationCount: 0,
  startedAt: '2026-12-15T10:00:00.000Z',
};

const PAYLOAD = {
  connectedAccountId: 'connection-id',
  runId: 'run-2',
  initialState: INITIAL_STATE,
};

const setStoredState = (state: TelegramHistoryImportState) =>
  mocks.kvGet.mockResolvedValue(state);

describe('restoreOverwrittenTelegramHistoryImportRun', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  it('restores a run an older run overwrote while finishing', async () => {
    setStoredState({
      ...INITIAL_STATE,
      runId: 'run-1',
      status: 'COMPLETED',
      startedAt: '2026-12-15T09:00:00.000Z',
    });

    await expect(
      restoreOverwrittenTelegramHistoryImportRun(PAYLOAD),
    ).resolves.toEqual(INITIAL_STATE);
    expect(mocks.kvSet).toHaveBeenCalledExactlyOnceWith(
      'telegram-history-import:connection-id',
      INITIAL_STATE,
    );
  });

  it('leaves a run that was cancelled or replaced by a newer one', async () => {
    for (const state of [
      { ...INITIAL_STATE, status: 'CANCELLED' },
      {
        ...INITIAL_STATE,
        runId: 'run-3',
        status: 'COMPLETED',
        startedAt: '2026-12-15T11:00:00.000Z',
      },
      {
        ...INITIAL_STATE,
        runId: 'run-3',
        startedAt: '2026-12-15T11:00:00.000Z',
      },
    ] satisfies TelegramHistoryImportState[]) {
      setStoredState(state);

      await expect(
        restoreOverwrittenTelegramHistoryImportRun(PAYLOAD),
      ).resolves.toBeNull();
    }

    expect(mocks.kvSet).not.toHaveBeenCalled();
  });

  it('leaves a planner queued before runs carried their initial state', async () => {
    await expect(
      restoreOverwrittenTelegramHistoryImportRun({
        connectedAccountId: 'connection-id',
        runId: 'run-2',
      }),
    ).resolves.toBeNull();
    expect(mocks.kvGet).not.toHaveBeenCalled();
  });
});
