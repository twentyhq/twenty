import { enqueueJobs } from 'twenty-sdk/logic-function';

import { INSTAGRAM_HISTORY_IMPORT_REFRESH_INTERVAL_MILLISECONDS } from 'src/constants/instagram-history-import-refresh-interval-milliseconds.constant';
import { INSTAGRAM_REFRESH_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export const scheduleInstagramHistoryImportRefresh = async ({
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
      INSTAGRAM_REFRESH_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER,
    jobs: [
      {
        jobId: `instagram-refresh-history-import-${runId}-${tick}`,
        payload: { connectedAccountId, runId, tick },
      },
    ],
    delayMs: INSTAGRAM_HISTORY_IMPORT_REFRESH_INTERVAL_MILLISECONDS,
  });
};
