import { beforeEach, describe, expect, it, vi } from 'vitest';

import applicationConfig from 'src/application-config';
import { chargeCompletedCallRecording } from 'src/logic-functions/flows/charge-completed-call-recording.util';

const { chargeCreditsMock, consumeFreeCallRecordingMinutesMock } = vi.hoisted(
  () => ({
    chargeCreditsMock: vi.fn(),
    consumeFreeCallRecordingMinutesMock: vi.fn(),
  }),
);

vi.mock('twenty-sdk/billing', () => ({
  chargeCredits: chargeCreditsMock,
}));

vi.mock(
  'src/logic-functions/data/consume-free-call-recording-minutes.util',
  () => ({
    consumeFreeCallRecordingMinutes: consumeFreeCallRecordingMinutesMock,
  }),
);

describe('chargeCompletedCallRecording', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    chargeCreditsMock.mockReset();
    chargeCreditsMock.mockResolvedValue(undefined);
    consumeFreeCallRecordingMinutesMock.mockReset();
    consumeFreeCallRecordingMinutesMock.mockResolvedValue(0);
  });

  it('charges prorated micro-credits with the recording duration in minutes', async () => {
    await chargeCompletedCallRecording({
      callRecordingId: 'call-recording-1',
      startedAt: '2026-06-10T09:00:00.000Z',
      endedAt: '2026-06-10T09:30:00.000Z',
    });

    expect(chargeCreditsMock).toHaveBeenCalledWith({
      operation: 'recordCall',
      creditsUsedMicro: 500_000,
      quantity: 30,
    });
  });

  it('charges only the minutes beyond the free ones, reporting every minute recorded', async () => {
    consumeFreeCallRecordingMinutesMock.mockResolvedValue(10);

    await chargeCompletedCallRecording({
      callRecordingId: 'call-recording-1',
      startedAt: '2026-06-10T09:00:00.000Z',
      endedAt: '2026-06-10T09:30:00.000Z',
    });

    expect(consumeFreeCallRecordingMinutesMock).toHaveBeenCalledWith(30);
    expect(chargeCreditsMock).toHaveBeenCalledWith({
      operation: 'recordCall',
      creditsUsedMicro: 333_333,
      quantity: 30,
    });
  });

  it('records a zero-credit charge when free minutes cover the recording', async () => {
    consumeFreeCallRecordingMinutesMock.mockResolvedValue(30);

    await chargeCompletedCallRecording({
      callRecordingId: 'call-recording-1',
      startedAt: '2026-06-10T09:00:00.000Z',
      endedAt: '2026-06-10T09:30:00.000Z',
    });

    expect(chargeCreditsMock).toHaveBeenCalledWith({
      operation: 'recordCall',
      creditsUsedMicro: 0,
      quantity: 30,
    });
  });

  it('bills every minute when free minutes cannot be read', async () => {
    consumeFreeCallRecordingMinutesMock.mockRejectedValue(
      new Error('HTTP 503'),
    );

    await chargeCompletedCallRecording({
      callRecordingId: 'call-recording-1',
      startedAt: '2026-06-10T09:00:00.000Z',
      endedAt: '2026-06-10T09:30:00.000Z',
    });

    expect(chargeCreditsMock).toHaveBeenCalledWith({
      operation: 'recordCall',
      creditsUsedMicro: 500_000,
      quantity: 30,
    });
    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining('billing all of it'),
    );
  });

  it('charges an operation the application declares as call recording', async () => {
    await chargeCompletedCallRecording({
      callRecordingId: 'call-recording-1',
      startedAt: '2026-06-10T09:00:00.000Z',
      endedAt: '2026-06-10T09:30:00.000Z',
    });

    expect(chargeCreditsMock).toHaveBeenCalledTimes(1);

    const [{ operation }] = chargeCreditsMock.mock.calls[0];

    expect(applicationConfig.config.billing?.operations?.[operation]).toEqual({
      operationType: 'CALL_RECORDING',
      label: 'Call recording',
    });
  });

  it('skips and warns loudly when timestamps are unusable', async () => {
    await chargeCompletedCallRecording({
      callRecordingId: 'call-recording-1',
      startedAt: undefined,
      endedAt: '2026-06-10T09:30:00.000Z',
    });

    expect(chargeCreditsMock).not.toHaveBeenCalled();
    expect(consumeFreeCallRecordingMinutesMock).not.toHaveBeenCalled();
    expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining('will not be billed'),
    );
  });
});
