import { enqueueJobs } from 'twenty-sdk/logic-function';

import { AIRCALL_IMPORT_PAST_CALLS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type AircallPastCallsPage } from 'src/logic-functions/types/aircall-past-calls-page.type';

export const enqueueAircallPastCallsPageOrThrow = async (
  pastCallsPage: AircallPastCallsPage,
): Promise<void> => {
  const { connectedAccountId, toUnixSeconds, page } = pastCallsPage;

  await enqueueJobs({
    logicFunctionUniversalIdentifier:
      AIRCALL_IMPORT_PAST_CALLS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
    jobs: [
      {
        payload: pastCallsPage,
        jobId: `aircall-past-calls-${connectedAccountId}-${toUnixSeconds}-${page}`,
      },
    ],
    // A call takes up to 14 of the 500 requests a minute that Twenty gives the app across all workspaces
    limiter: { max: 1, durationMs: 60_000 },
  });
};
