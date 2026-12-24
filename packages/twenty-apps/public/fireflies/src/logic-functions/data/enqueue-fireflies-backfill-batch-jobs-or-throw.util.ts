import { enqueueJobs } from 'twenty-sdk/logic-function';

import { FIREFLIES_BACKFILL_BATCH_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { FIREFLIES_BACKFILL_BATCH_LIMITER } from 'src/logic-functions/constants/fireflies-backfill-batch-limiter.constant';
import { FIREFLIES_BACKFILL_RETRY_LIMIT } from 'src/logic-functions/constants/fireflies-backfill-retry-limit.constant';
import { type FirefliesBackfillBatchPayload } from 'src/logic-functions/schemas/fireflies-backfill-batch-payload.schema';
import { isDefined } from 'src/utils/is-defined';

export const enqueueFirefliesBackfillBatchJobsOrThrow = async ({
  payloads,
  delayMilliseconds,
}: {
  payloads: FirefliesBackfillBatchPayload[];
  delayMilliseconds?: number;
}): Promise<void> => {
  const enqueueResult = await enqueueJobs({
    logicFunctionUniversalIdentifier:
      FIREFLIES_BACKFILL_BATCH_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
    jobs: payloads.map((payload) => ({ payload })),
    retryLimit: FIREFLIES_BACKFILL_RETRY_LIMIT,
    // The platform refuses a delay and a limiter together.
    ...(isDefined(delayMilliseconds)
      ? { delayMs: delayMilliseconds }
      : { limiter: FIREFLIES_BACKFILL_BATCH_LIMITER }),
  });

  if (!enqueueResult.enqueued) {
    throw new Error('the job queue refused the batch');
  }
};
