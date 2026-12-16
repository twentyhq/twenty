import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  refreshTelegramHistoryImportState: vi.fn(),
  scheduleTelegramHistoryImportRefresh: vi.fn(),
}));

vi.mock('twenty-sdk/define', () => ({
  defineLogicFunction: (config: unknown) => config,
}));

vi.mock(
  'src/logic-functions/utils/refresh-telegram-history-import-state.util',
  () => ({
    refreshTelegramHistoryImportState: mocks.refreshTelegramHistoryImportState,
  }),
);

vi.mock(
  'src/logic-functions/utils/schedule-telegram-history-import-refresh.util',
  () => ({
    scheduleTelegramHistoryImportRefresh:
      mocks.scheduleTelegramHistoryImportRefresh,
  }),
);

const { telegramRefreshHistoryImportHandler } =
  await import('src/logic-functions/telegram-refresh-history-import');

const PAYLOAD = {
  connectedAccountId: 'connection-id',
  runId: 'run-1',
  tick: 2,
};

describe('telegramRefreshHistoryImportHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('checks the run again later while it imports', async () => {
    mocks.refreshTelegramHistoryImportState.mockResolvedValue({
      runId: 'run-1',
      status: 'IMPORTING',
    });

    await expect(telegramRefreshHistoryImportHandler(PAYLOAD)).resolves.toEqual(
      {
        status: 'IMPORTING',
      },
    );
    expect(
      mocks.scheduleTelegramHistoryImportRefresh,
    ).toHaveBeenCalledExactlyOnceWith({ ...PAYLOAD, tick: 3 });
  });

  it.each([
    [{ runId: 'run-1', status: 'COMPLETED' }, 'COMPLETED'],
    [{ runId: 'run-2', status: 'IMPORTING' }, 'REPLACED'],
    [null, 'REPLACED'],
  ])('stops once the run is over (%o)', async (state, status) => {
    mocks.refreshTelegramHistoryImportState.mockResolvedValue(state);

    await expect(telegramRefreshHistoryImportHandler(PAYLOAD)).resolves.toEqual(
      {
        status,
      },
    );
    expect(mocks.scheduleTelegramHistoryImportRefresh).not.toHaveBeenCalled();
  });
});
