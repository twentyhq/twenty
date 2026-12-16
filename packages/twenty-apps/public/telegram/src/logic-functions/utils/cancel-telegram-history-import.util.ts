import { getTelegramHistoryImportState } from 'src/logic-functions/utils/get-telegram-history-import-state.util';
import { finishTelegramHistoryImport } from 'src/logic-functions/utils/refresh-telegram-history-import-state.util';

export const cancelTelegramHistoryImport = async (
  connectedAccountId: string,
): Promise<void> => {
  const state = await getTelegramHistoryImportState(connectedAccountId);

  if (state?.status !== 'IMPORTING') {
    return;
  }

  await finishTelegramHistoryImport({
    connectedAccountId,
    state: {
      ...state,
      status: 'CANCELLED',
      finishedAt: new Date().toISOString(),
    },
  });
};
