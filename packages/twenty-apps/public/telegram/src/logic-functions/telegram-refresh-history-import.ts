import { defineLogicFunction } from 'twenty-sdk/define';

import { TELEGRAM_REFRESH_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { refreshTelegramHistoryImportState } from 'src/logic-functions/utils/refresh-telegram-history-import-state.util';
import { scheduleTelegramHistoryImportRefresh } from 'src/logic-functions/utils/schedule-telegram-history-import-refresh.util';

export const telegramRefreshHistoryImportHandler = async ({
  connectedAccountId,
  runId,
  tick = 0,
}: {
  connectedAccountId: string;
  runId: string;
  tick?: number;
}): Promise<{ status: string }> => {
  const state = await refreshTelegramHistoryImportState(connectedAccountId);

  if (state?.runId !== runId || state.status !== 'IMPORTING') {
    return { status: state?.runId === runId ? state.status : 'REPLACED' };
  }

  await scheduleTelegramHistoryImportRefresh({
    connectedAccountId,
    runId,
    tick: tick + 1,
  });

  return { status: state.status };
};

export default defineLogicFunction({
  universalIdentifier: TELEGRAM_REFRESH_HISTORY_IMPORT_UNIVERSAL_IDENTIFIER,
  name: 'telegram-refresh-history-import',
  description:
    'Moves a Telegram history import on while nobody has its settings open: queues lost conversations again and records the run as finished.',
  timeoutSeconds: 30,
  retryLimit: 3,
  handler: telegramRefreshHistoryImportHandler,
});
