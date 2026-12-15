import { defineLogicFunction } from 'twenty-sdk/define';

import { WHATSAPP_REFRESH_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { refreshWhatsappHistoryImportState } from 'src/logic-functions/utils/refresh-whatsapp-history-import-state.util';
import { scheduleWhatsappHistoryImportRefresh } from 'src/logic-functions/utils/schedule-whatsapp-history-import-refresh.util';

export const whatsappRefreshHistoryImportHandler = async ({
  connectedAccountId,
  runId,
  tick = 0,
}: {
  connectedAccountId: string;
  runId: string;
  tick?: number;
}): Promise<{ status: string }> => {
  const state = await refreshWhatsappHistoryImportState(connectedAccountId);

  if (state?.runId !== runId || state.status !== 'IMPORTING') {
    return { status: state?.runId === runId ? state.status : 'REPLACED' };
  }

  await scheduleWhatsappHistoryImportRefresh({
    connectedAccountId,
    runId,
    tick: tick + 1,
  });

  return { status: state.status };
};

export default defineLogicFunction({
  universalIdentifier: WHATSAPP_REFRESH_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER,
  name: 'whatsapp-refresh-history-import',
  description:
    'Moves a WhatsApp history import on while nobody has its settings open: queues lost conversations again and records the run as finished.',
  timeoutSeconds: 30,
  retryLimit: 3,
  handler: whatsappRefreshHistoryImportHandler,
});
