import { enqueueJobs } from 'twenty-sdk/logic-function';

import { FIREFLIES_BACKFILL_BATCH_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { FIREFLIES_BACKFILL_BATCH_RETRY_LIMIT } from 'src/logic-functions/constants/fireflies-backfill-batch-retry-limit.constant';
import { FIREFLIES_BACKFILL_MAX_BATCH_DELAY_MILLISECONDS } from 'src/logic-functions/constants/fireflies-backfill-max-batch-delay-milliseconds.constant';
import { FIREFLIES_BACKFILL_BATCH_STAGGER_MILLISECONDS } from 'src/logic-functions/constants/fireflies-backfill-batch-stagger-milliseconds.constant';

export const enqueueFirefliesBackfillBatches = async ({
  transcriptIdBatches,
}: {
  transcriptIdBatches: string[][];
}): Promise<void> => {
  for (const [batchIndex, transcriptIds] of transcriptIdBatches.entries()) {
    try {
      const enqueueResult = await enqueueJobs({
        logicFunctionUniversalIdentifier:
          FIREFLIES_BACKFILL_BATCH_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
        jobs: [{ payload: { transcriptIds } }],
        retryLimit: FIREFLIES_BACKFILL_BATCH_RETRY_LIMIT,
        delayMs: Math.min(
          batchIndex * FIREFLIES_BACKFILL_BATCH_STAGGER_MILLISECONDS,
          FIREFLIES_BACKFILL_MAX_BATCH_DELAY_MILLISECONDS,
        ),
      });

      if (!enqueueResult.enqueued) {
        throw new Error('the job queue refused the batch');
      }
    } catch (error) {
      throw Object.assign(
        new Error(
          `Fireflies backfill enqueued ${batchIndex} of ${transcriptIdBatches.length} batches before enqueue failed: ${
            error instanceof Error ? error.message : String(error)
          }`,
        ),
        { cause: error },
      );
    }
  }
};
