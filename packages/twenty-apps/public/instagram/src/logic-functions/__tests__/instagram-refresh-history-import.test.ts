import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  refreshInstagramHistoryImportState: vi.fn(),
  scheduleInstagramHistoryImportRefresh: vi.fn(),
}));

vi.mock('twenty-sdk/define', () => ({
  defineLogicFunction: (config: unknown) => config,
}));

vi.mock(
  'src/logic-functions/utils/refresh-instagram-history-import-state.util',
  () => ({
    refreshInstagramHistoryImportState: mocks.refreshInstagramHistoryImportState,
  }),
);

vi.mock(
  'src/logic-functions/utils/schedule-instagram-history-import-refresh.util',
  () => ({
    scheduleInstagramHistoryImportRefresh:
      mocks.scheduleInstagramHistoryImportRefresh,
  }),
);

const { instagramRefreshHistoryImportHandler } =
  await import('src/logic-functions/instagram-refresh-history-import');

const PAYLOAD = {
  connectedAccountId: 'connection-id',
  runId: 'run-1',
  tick: 2,
};

describe('instagramRefreshHistoryImportHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('checks the run again later while it imports', async () => {
    mocks.refreshInstagramHistoryImportState.mockResolvedValue({
      runId: 'run-1',
      status: 'IMPORTING',
    });

    await expect(instagramRefreshHistoryImportHandler(PAYLOAD)).resolves.toEqual(
      {
        status: 'IMPORTING',
      },
    );
    expect(
      mocks.scheduleInstagramHistoryImportRefresh,
    ).toHaveBeenCalledExactlyOnceWith({ ...PAYLOAD, tick: 3 });
  });

  it.each([
    [{ runId: 'run-1', status: 'COMPLETED' }, 'COMPLETED'],
    [{ runId: 'run-2', status: 'IMPORTING' }, 'REPLACED'],
    [null, 'REPLACED'],
  ])('stops once the run is over (%o)', async (state, status) => {
    mocks.refreshInstagramHistoryImportState.mockResolvedValue(state);

    await expect(instagramRefreshHistoryImportHandler(PAYLOAD)).resolves.toEqual(
      {
        status,
      },
    );
    expect(mocks.scheduleInstagramHistoryImportRefresh).not.toHaveBeenCalled();
  });
});
