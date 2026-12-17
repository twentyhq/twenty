import { enqueueJobs } from 'twenty-sdk/logic-function';

import { LINKEDIN_HISTORY_IMPORT_REFRESH_INTERVAL_MILLISECONDS } from 'src/constants/linkedin-history-import-refresh-interval-milliseconds.constant';
import { LINKEDIN_REFRESH_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export const scheduleLinkedinHistoryImportRefresh = async ({
  connectedAccountId,
  runId,
  tick = 0,
}: {
  connectedAccountId: string;
  runId: string;
  tick?: number;
}): Promise<void> => {
  await enqueueJobs({
    logicFunctionUniversalIdentifier:
      LINKEDIN_REFRESH_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER,
    jobs: [
      {
        jobId: `linkedin-refresh-history-import-${runId}-${tick}`,
        payload: { connectedAccountId, runId, tick },
      },
    ],
    delayMs: LINKEDIN_HISTORY_IMPORT_REFRESH_INTERVAL_MILLISECONDS,
  });
};
