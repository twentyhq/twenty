import { enqueueJobs } from 'twenty-sdk/logic-function';

import { FIREFLIES_BACKFILL_BATCH_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { FIREFLIES_BACKFILL_BATCH_LIMITER } from 'src/logic-functions/constants/fireflies-backfill-batch-limiter.constant';
import { FIREFLIES_JOB_RETRY_LIMIT } from 'src/logic-functions/constants/fireflies-job-retry-limit.constant';
import { type FirefliesBackfillBatchPayload } from 'src/logic-functions/schemas/fireflies-backfill-batch-payload.schema';

export const enqueueFirefliesBackfillBatchJobsOrThrow = async ({
  payloads,
}: {
  payloads: FirefliesBackfillBatchPayload[];
}): Promise<void> => {
  const enqueueResult = await enqueueJobs({
    logicFunctionUniversalIdentifier:
      FIREFLIES_BACKFILL_BATCH_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
    jobs: payloads.map((payload) => ({ payload })),
    retryLimit: FIREFLIES_JOB_RETRY_LIMIT,
    limiter: FIREFLIES_BACKFILL_BATCH_LIMITER,
  });

  if (!enqueueResult.enqueued) {
    throw new Error('the job queue refused the batch');
  }
};
