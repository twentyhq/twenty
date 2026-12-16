import { type TelegramHistoryImportState } from 'src/types/telegram-history-import-state.type';
import { getTelegramHistoryImportState } from 'src/logic-functions/utils/get-telegram-history-import-state.util';

export const getActiveTelegramHistoryImportState = async ({
  connectedAccountId,
  runId,
}: {
  connectedAccountId: string;
  runId: string;
}): Promise<TelegramHistoryImportState | null> => {
  const state = await getTelegramHistoryImportState(connectedAccountId);

  return state?.runId === runId && state.status === 'IMPORTING' ? state : null;
};
