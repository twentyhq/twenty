import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  refreshLinkedinHistoryImportState: vi.fn(),
  scheduleLinkedinHistoryImportRefresh: vi.fn(),
}));

vi.mock('twenty-sdk/define', () => ({
  defineLogicFunction: (config: unknown) => config,
}));

vi.mock(
  'src/logic-functions/utils/refresh-linkedin-history-import-state.util',
  () => ({
    refreshLinkedinHistoryImportState: mocks.refreshLinkedinHistoryImportState,
  }),
);

vi.mock(
  'src/logic-functions/utils/schedule-linkedin-history-import-refresh.util',
  () => ({
    scheduleLinkedinHistoryImportRefresh:
      mocks.scheduleLinkedinHistoryImportRefresh,
  }),
);

const { linkedinRefreshHistoryImportHandler } =
  await import('src/logic-functions/linkedin-refresh-history-import');

const PAYLOAD = {
  connectedAccountId: 'connection-id',
  runId: 'run-1',
  tick: 2,
};

describe('linkedinRefreshHistoryImportHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('checks the run again later while it imports', async () => {
    mocks.refreshLinkedinHistoryImportState.mockResolvedValue({
      runId: 'run-1',
      status: 'IMPORTING',
    });

    await expect(linkedinRefreshHistoryImportHandler(PAYLOAD)).resolves.toEqual(
      {
        status: 'IMPORTING',
      },
    );
    expect(
      mocks.scheduleLinkedinHistoryImportRefresh,
    ).toHaveBeenCalledExactlyOnceWith({ ...PAYLOAD, tick: 3 });
  });

  it.each([
    [{ runId: 'run-1', status: 'COMPLETED' }, 'COMPLETED'],
    [{ runId: 'run-2', status: 'IMPORTING' }, 'REPLACED'],
    [null, 'REPLACED'],
  ])('stops once the run is over (%o)', async (state, status) => {
    mocks.refreshLinkedinHistoryImportState.mockResolvedValue(state);

    await expect(linkedinRefreshHistoryImportHandler(PAYLOAD)).resolves.toEqual(
      {
        status,
      },
    );
    expect(mocks.scheduleLinkedinHistoryImportRefresh).not.toHaveBeenCalled();
  });
});
