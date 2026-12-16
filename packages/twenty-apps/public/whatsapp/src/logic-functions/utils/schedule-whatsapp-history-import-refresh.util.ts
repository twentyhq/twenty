import { enqueueJobs } from 'twenty-sdk/logic-function';

import { WHATSAPP_HISTORY_IMPORT_REFRESH_INTERVAL_MILLISECONDS } from 'src/constants/whatsapp-history-import-refresh-interval-milliseconds.constant';
import { WHATSAPP_REFRESH_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export const scheduleWhatsappHistoryImportRefresh = async ({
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
      WHATSAPP_REFRESH_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER,
    jobs: [
      {
        jobId: `whatsapp-refresh-history-import-${runId}-${tick}`,
        payload: { connectedAccountId, runId, tick },
      },
    ],
    delayMs: WHATSAPP_HISTORY_IMPORT_REFRESH_INTERVAL_MILLISECONDS,
  });
};
