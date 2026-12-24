import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';

import { MAX_JOBS_PER_ENQUEUE_JOBS_CALL } from 'src/logic-functions/constants/max-jobs-per-enqueue-jobs-call.constant';
import { enqueueFirefliesBackfillBatchJobsOrThrow } from 'src/logic-functions/data/enqueue-fireflies-backfill-batch-jobs-or-throw.util';
import { chunkIntoBatches } from 'src/utils/chunk-into-batches.util';

export const enqueueFirefliesBackfillBatches = async ({
  transcriptIdBatches,
}: {
  transcriptIdBatches: string[][];
}): Promise<void> => {
  let enqueuedBatchCount = 0;

  for (const enqueuedTranscriptIdBatches of chunkIntoBatches(
    transcriptIdBatches,
    MAX_JOBS_PER_ENQUEUE_JOBS_CALL,
  )) {
    try {
      await enqueueFirefliesBackfillBatchJobsOrThrow({
        payloads: enqueuedTranscriptIdBatches.map((transcriptIds) => ({
          transcriptIds,
        })),
      });
    } catch (error) {
      throw Object.assign(
        new RetryableLogicFunctionError(
          `Fireflies backfill enqueued ${enqueuedBatchCount} of ${transcriptIdBatches.length} batches before enqueue failed: ${
            error instanceof Error ? error.message : String(error)
          }`,
        ),
        { cause: error },
      );
    }

    enqueuedBatchCount += enqueuedTranscriptIdBatches.length;
  }
};
