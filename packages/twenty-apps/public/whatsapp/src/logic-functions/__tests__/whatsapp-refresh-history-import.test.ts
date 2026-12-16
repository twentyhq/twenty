import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  refreshWhatsappHistoryImportState: vi.fn(),
  scheduleWhatsappHistoryImportRefresh: vi.fn(),
}));

vi.mock('twenty-sdk/define', () => ({
  defineLogicFunction: (config: unknown) => config,
}));

vi.mock(
  'src/logic-functions/utils/refresh-whatsapp-history-import-state.util',
  () => ({
    refreshWhatsappHistoryImportState: mocks.refreshWhatsappHistoryImportState,
  }),
);

vi.mock(
  'src/logic-functions/utils/schedule-whatsapp-history-import-refresh.util',
  () => ({
    scheduleWhatsappHistoryImportRefresh:
      mocks.scheduleWhatsappHistoryImportRefresh,
  }),
);

const { whatsappRefreshHistoryImportHandler } =
  await import('src/logic-functions/whatsapp-refresh-history-import');

const PAYLOAD = {
  connectedAccountId: 'connection-id',
  runId: 'run-1',
  tick: 2,
};

describe('whatsappRefreshHistoryImportHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('checks the run again later while it imports', async () => {
    mocks.refreshWhatsappHistoryImportState.mockResolvedValue({
      runId: 'run-1',
      status: 'IMPORTING',
    });

    await expect(whatsappRefreshHistoryImportHandler(PAYLOAD)).resolves.toEqual(
      {
        status: 'IMPORTING',
      },
    );
    expect(
      mocks.scheduleWhatsappHistoryImportRefresh,
    ).toHaveBeenCalledExactlyOnceWith({ ...PAYLOAD, tick: 3 });
  });

  it.each([
    [{ runId: 'run-1', status: 'COMPLETED' }, 'COMPLETED'],
    [{ runId: 'run-2', status: 'IMPORTING' }, 'REPLACED'],
    [null, 'REPLACED'],
  ])('stops once the run is over (%o)', async (state, status) => {
    mocks.refreshWhatsappHistoryImportState.mockResolvedValue(state);

    await expect(whatsappRefreshHistoryImportHandler(PAYLOAD)).resolves.toEqual(
      {
        status,
      },
    );
    expect(mocks.scheduleWhatsappHistoryImportRefresh).not.toHaveBeenCalled();
  });
});
