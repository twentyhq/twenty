import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';

import { FIREFLIES_BACKFILL_BATCH_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { enqueueFirefliesBackfillBatches } from 'src/logic-functions/data/enqueue-fireflies-backfill-batches.util';

const enqueueJobsMock = vi.hoisted(() => vi.fn());

vi.mock('twenty-sdk/logic-function', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  enqueueJobs: enqueueJobsMock,
}));

describe('enqueueFirefliesBackfillBatches', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    enqueueJobsMock.mockResolvedValue({ enqueued: true });
  });

  it('enqueues every batch in one call paced by the limiter', async () => {
    await enqueueFirefliesBackfillBatches({
      transcriptIdBatches: [['call-1', 'call-2'], ['call-3']],
    });

    expect(enqueueJobsMock).toHaveBeenCalledTimes(1);
    expect(enqueueJobsMock).toHaveBeenCalledWith({
      logicFunctionUniversalIdentifier:
        FIREFLIES_BACKFILL_BATCH_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      jobs: [
        { payload: { transcriptIds: ['call-1', 'call-2'] } },
        { payload: { transcriptIds: ['call-3'] } },
      ],
      retryLimit: 2,
      limiter: { max: 1, durationMs: 60_000 },
    });
  });

  it('splits large histories and reports partial progress when a call fails', async () => {
    enqueueJobsMock
      .mockResolvedValueOnce({ enqueued: true })
      .mockRejectedValueOnce(new Error('Network failed'));

    const enqueuePromise = enqueueFirefliesBackfillBatches({
      transcriptIdBatches: Array.from({ length: 401 }, (_, batchIndex) => [
        `call-${batchIndex}`,
      ]),
    });

    await expect(enqueuePromise).rejects.toBeInstanceOf(
      RetryableLogicFunctionError,
    );
    await expect(enqueuePromise).rejects.toThrow(
      'Fireflies backfill enqueued 200 of 401 batches before enqueue failed: Network failed',
    );
    expect(enqueueJobsMock).toHaveBeenCalledTimes(2);
    expect(enqueueJobsMock.mock.calls[0][0].jobs).toHaveLength(200);
  });
});
