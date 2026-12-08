import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SCHEDULED_RECALL_BOT_CANCELLATION_JOB_LIMITER } from 'src/logic-functions/constants/scheduled-recall-bot-cancellation-job-limiter';
import { cancelScheduledRecallBotsHandler } from 'src/logic-functions/cancel-scheduled-recall-bots';

const { cancelRecallBotMock, enqueueJobsMock } = vi.hoisted(() => ({
  cancelRecallBotMock: vi.fn(),
  enqueueJobsMock: vi.fn(),
}));

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: class {},
}));

vi.mock('twenty-sdk/logic-function', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  enqueueJobs: enqueueJobsMock,
}));

vi.mock(
  'src/logic-functions/flows/cancel-recall-bot-for-canceled-call-recording.util',
  () => ({ cancelRecallBotForCanceledCallRecording: cancelRecallBotMock }),
);

describe('cancelScheduledRecallBotsHandler', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    cancelRecallBotMock.mockReset().mockResolvedValue('canceled');
    enqueueJobsMock.mockReset().mockResolvedValue({ enqueued: true });
  });

  it('cancels the one bot of its job', async () => {
    const result = await cancelScheduledRecallBotsHandler({
      callRecordingId: 'call-recording-1',
      externalBotId: 'recall-bot-1',
    });

    expect(result).toEqual({
      callRecordingId: 'call-recording-1',
      outcome: 'canceled',
    });
    expect(cancelRecallBotMock).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        callRecordingId: 'call-recording-1',
        externalBotId: 'recall-bot-1',
      }),
    );
  });

  it('leaves a bot it could not cancel to the follow-up instead of failing the job', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    cancelRecallBotMock.mockRejectedValueOnce(new Error('Twenty API down'));

    const result = await cancelScheduledRecallBotsHandler({
      callRecordingId: 'call-recording-1',
      externalBotId: 'recall-bot-1',
    });

    expect(result).toEqual({
      callRecordingId: 'call-recording-1',
      outcome: 'failed',
    });
  });

  it('skips a cancellation without a bot id instead of planning every cancellation', async () => {
    const result = await cancelScheduledRecallBotsHandler({
      callRecordingId: 'call-recording-1',
    });

    expect(result).toEqual(expect.objectContaining({ status: 'skipped' }));
    expect(cancelRecallBotMock).not.toHaveBeenCalled();
    expect(enqueueJobsMock).not.toHaveBeenCalled();
  });

  it('splits a batch queued before deploy into one paced job per bot', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const result = await cancelScheduledRecallBotsHandler({
      scheduledRecallBotCancellations: [
        { callRecordingId: 'call-recording-1', externalBotId: 'recall-bot-1' },
        { callRecordingId: 'call-recording-2' },
        { callRecordingId: 'call-recording-3', externalBotId: 'recall-bot-3' },
      ],
    });

    expect(result).toEqual({ requeuedCancellationCount: 2 });
    expect(cancelRecallBotMock).not.toHaveBeenCalled();
    expect(enqueueJobsMock).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        payloads: [
          {
            callRecordingId: 'call-recording-1',
            externalBotId: 'recall-bot-1',
          },
          {
            callRecordingId: 'call-recording-3',
            externalBotId: 'recall-bot-3',
          },
        ],
        limiter: SCHEDULED_RECALL_BOT_CANCELLATION_JOB_LIMITER,
      }),
    );
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('ignored 1 of 3 entries'),
    );
  });
});
