import { enqueueJobs } from 'twenty-sdk/logic-function';

import { ALLO_BACKFILL_JOB_RETRY_LIMIT } from 'src/constants/allo-backfill-job-retry-limit.constant';
import { ALLO_BACKFILL_CALLS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type AlloBackfillPage } from 'src/logic-functions/types/allo-backfill-page.type';

export const enqueueAlloBackfillPageOrThrow = async (
  backfillPage: AlloBackfillPage,
): Promise<void> => {
  await enqueueJobs({
    logicFunctionUniversalIdentifier:
      ALLO_BACKFILL_CALLS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
    retryLimit: ALLO_BACKFILL_JOB_RETRY_LIMIT,
    jobs: [
      {
        payload: backfillPage,
        jobId: `allo-backfill-${backfillPage.connectedAccountId}-${backfillPage.page}`,
      },
    ],
  });
};
