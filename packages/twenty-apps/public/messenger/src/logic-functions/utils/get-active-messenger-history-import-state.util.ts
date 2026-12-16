import { type MessengerHistoryImportState } from 'src/types/messenger-history-import-state.type';
import { getMessengerHistoryImportState } from 'src/logic-functions/utils/get-messenger-history-import-state.util';

export const getActiveMessengerHistoryImportState = async ({
  connectedAccountId,
  runId,
}: {
  connectedAccountId: string;
  runId: string;
}): Promise<MessengerHistoryImportState | null> => {
  const state = await getMessengerHistoryImportState(connectedAccountId);

  return state?.runId === runId && state.status === 'IMPORTING' ? state : null;
};
