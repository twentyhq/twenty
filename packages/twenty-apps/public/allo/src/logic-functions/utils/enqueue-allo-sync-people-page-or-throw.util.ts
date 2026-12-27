import { enqueueJobs } from 'twenty-sdk/logic-function';

import { ALLO_SYNC_PEOPLE_JOB_RETRY_LIMIT } from 'src/constants/allo-sync-people.constant';
import { ALLO_SYNC_PEOPLE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export type AlloSyncPeoplePage = {
  connectedAccountId: string;
  runId: string;
  page: number;
  after?: string;
};

export const enqueueAlloSyncPeoplePageOrThrow = async ({
  delayMilliseconds,
  ...syncPeoplePage
}: AlloSyncPeoplePage & { delayMilliseconds?: number }): Promise<void> => {
  await enqueueJobs({
    logicFunctionUniversalIdentifier:
      ALLO_SYNC_PEOPLE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
    retryLimit: ALLO_SYNC_PEOPLE_JOB_RETRY_LIMIT,
    delayMs: delayMilliseconds,
    jobs: [
      {
        payload: syncPeoplePage,
        jobId: `allo-sync-people-${syncPeoplePage.runId}-${syncPeoplePage.page}`,
      },
    ],
  });
};
