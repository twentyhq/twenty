import { enqueueJobs } from 'twenty-sdk/logic-function';

import { TELEGRAM_HISTORY_IMPORT_REFRESH_INTERVAL_MILLISECONDS } from 'src/constants/telegram-history-import-refresh-interval-milliseconds.constant';
import { TELEGRAM_REFRESH_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export const scheduleTelegramHistoryImportRefresh = async ({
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
      TELEGRAM_REFRESH_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER,
    jobs: [
      {
        jobId: `telegram-refresh-history-import-${runId}-${tick}`,
        payload: { connectedAccountId, runId, tick },
      },
    ],
    delayMs: TELEGRAM_HISTORY_IMPORT_REFRESH_INTERVAL_MILLISECONDS,
  });
};
