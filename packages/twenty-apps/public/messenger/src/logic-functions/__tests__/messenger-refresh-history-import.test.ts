import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  refreshMessengerHistoryImportState: vi.fn(),
  scheduleMessengerHistoryImportRefresh: vi.fn(),
}));

vi.mock('twenty-sdk/define', () => ({
  defineLogicFunction: (config: unknown) => config,
}));

vi.mock(
  'src/logic-functions/utils/refresh-messenger-history-import-state.util',
  () => ({
    refreshMessengerHistoryImportState:
      mocks.refreshMessengerHistoryImportState,
  }),
);

vi.mock(
  'src/logic-functions/utils/schedule-messenger-history-import-refresh.util',
  () => ({
    scheduleMessengerHistoryImportRefresh:
      mocks.scheduleMessengerHistoryImportRefresh,
  }),
);

const { messengerRefreshHistoryImportHandler } =
  await import('src/logic-functions/messenger-refresh-history-import');

const PAYLOAD = {
  connectedAccountId: 'connection-id',
  runId: 'run-1',
  tick: 2,
};

describe('messengerRefreshHistoryImportHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('checks the run again later while it imports', async () => {
    mocks.refreshMessengerHistoryImportState.mockResolvedValue({
      runId: 'run-1',
      status: 'IMPORTING',
    });

    await expect(
      messengerRefreshHistoryImportHandler(PAYLOAD),
    ).resolves.toEqual({
      status: 'IMPORTING',
    });
    expect(
      mocks.scheduleMessengerHistoryImportRefresh,
    ).toHaveBeenCalledExactlyOnceWith({ ...PAYLOAD, tick: 3 });
  });

  it.each([
    [{ runId: 'run-1', status: 'COMPLETED' }, 'COMPLETED'],
    [{ runId: 'run-2', status: 'IMPORTING' }, 'REPLACED'],
    [null, 'REPLACED'],
  ])('stops once the run is over (%o)', async (state, status) => {
    mocks.refreshMessengerHistoryImportState.mockResolvedValue(state);

    await expect(
      messengerRefreshHistoryImportHandler(PAYLOAD),
    ).resolves.toEqual({
      status,
    });
    expect(mocks.scheduleMessengerHistoryImportRefresh).not.toHaveBeenCalled();
  });
});
