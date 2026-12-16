import { enqueueJobs } from 'twenty-sdk/logic-function';

import { MESSENGER_HISTORY_IMPORT_REFRESH_INTERVAL_MILLISECONDS } from 'src/constants/messenger-history-import.constant';
import { MESSENGER_REFRESH_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export const scheduleMessengerHistoryImportRefresh = async ({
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
      MESSENGER_REFRESH_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER,
    jobs: [
      {
        jobId: `messenger-refresh-history-import-${runId}-${tick}`,
        payload: { connectedAccountId, runId, tick },
      },
    ],
    delayMs: MESSENGER_HISTORY_IMPORT_REFRESH_INTERVAL_MILLISECONDS,
  });
};
