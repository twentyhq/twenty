import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CANCEL_SCHEDULED_RECALL_BOTS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { MAX_PAYLOADS_PER_ENQUEUE_JOBS_CALL } from 'src/logic-functions/constants/max-payloads-per-enqueue-jobs-call';
import { SCHEDULED_RECALL_BOT_CANCELLATION_JOB_LIMITER } from 'src/logic-functions/constants/scheduled-recall-bot-cancellation-job-limiter';
import { enqueueScheduledRecallBotCancellations } from 'src/logic-functions/data/enqueue-scheduled-recall-bot-cancellations.util';

const enqueueJobsMock = vi.hoisted(() => vi.fn());

vi.mock('twenty-sdk/logic-function', () => ({
  enqueueJobs: enqueueJobsMock,
}));

const buildCancellations = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    callRecordingId: `call-recording-${index}`,
    externalBotId: `recall-bot-${index}`,
  }));

describe('enqueueScheduledRecallBotCancellations', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    enqueueJobsMock.mockReset().mockResolvedValue({ enqueued: true });
  });

  it('enqueues one job per bot, paced by the cancellation limiter', async () => {
    const enqueuedCancellationCount =
      await enqueueScheduledRecallBotCancellations(buildCancellations(2));

    expect(enqueuedCancellationCount).toBe(2);
    expect(enqueueJobsMock).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        logicFunctionUniversalIdentifier:
          CANCEL_SCHEDULED_RECALL_BOTS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
        payloads: buildCancellations(2),
        limiter: SCHEDULED_RECALL_BOT_CANCELLATION_JOB_LIMITER,
      }),
    );
    expect(enqueueJobsMock.mock.calls[0][0]).not.toHaveProperty('delayMs');
  });

  it('enqueues nothing without cancellations', async () => {
    expect(await enqueueScheduledRecallBotCancellations([])).toBe(0);
    expect(enqueueJobsMock).not.toHaveBeenCalled();
  });

  it('fails when no cancellation could be enqueued', async () => {
    enqueueJobsMock.mockRejectedValueOnce(new Error('Queue unavailable'));

    await expect(
      enqueueScheduledRecallBotCancellations(buildCancellations(1)),
    ).rejects.toThrow('Queue unavailable');
  });

  it('keeps the cancellations already enqueued when a later batch fails', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    enqueueJobsMock
      .mockResolvedValueOnce({ enqueued: true })
      .mockRejectedValueOnce(new Error('Queue unavailable'));

    const enqueuedCancellationCount =
      await enqueueScheduledRecallBotCancellations(
        buildCancellations(MAX_PAYLOADS_PER_ENQUEUE_JOBS_CALL + 1),
      );

    expect(enqueuedCancellationCount).toBe(MAX_PAYLOADS_PER_ENQUEUE_JOBS_CALL);
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining(
        `enqueued ${MAX_PAYLOADS_PER_ENQUEUE_JOBS_CALL} of ${MAX_PAYLOADS_PER_ENQUEUE_JOBS_CALL + 1} bots`,
      ),
    );
  });
});
