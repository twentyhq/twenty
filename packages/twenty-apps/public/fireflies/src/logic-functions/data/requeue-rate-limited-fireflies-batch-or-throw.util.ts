import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';

import { FIREFLIES_BACKFILL_MAX_BATCH_DELAY_MILLISECONDS } from 'src/logic-functions/constants/fireflies-backfill-max-batch-delay-milliseconds.constant';
import { FIREFLIES_BACKFILL_MAX_REQUEUE_ATTEMPTS } from 'src/logic-functions/constants/fireflies-backfill-max-requeue-attempts.constant';
import { enqueueFirefliesBackfillBatchJobsOrThrow } from 'src/logic-functions/data/enqueue-fireflies-backfill-batch-jobs-or-throw.util';

export const requeueRateLimitedFirefliesBatchOrThrow = async ({
  transcriptIds,
  requeueAttempt,
  retryAfterMilliseconds,
}: {
  transcriptIds: string[];
  requeueAttempt: number;
  retryAfterMilliseconds: number;
}): Promise<void> => {
  if (requeueAttempt >= FIREFLIES_BACKFILL_MAX_REQUEUE_ATTEMPTS) {
    throw new Error(
      `Fireflies backfill batch is still rate limited after ${requeueAttempt} requeues; dropping ${transcriptIds.length} calls`,
    );
  }

  try {
    await enqueueFirefliesBackfillBatchJobsOrThrow({
      payloads: [
        {
          transcriptIds,
          requeueAttempt: requeueAttempt + 1,
          isWaitingForRateLimit: true,
        },
      ],
      delayMilliseconds: Math.min(
        retryAfterMilliseconds,
        FIREFLIES_BACKFILL_MAX_BATCH_DELAY_MILLISECONDS,
      ),
    });
  } catch (error) {
    throw Object.assign(
      new RetryableLogicFunctionError(
        'Failed to requeue a rate limited Fireflies backfill batch',
      ),
      { cause: error },
    );
  }
};
