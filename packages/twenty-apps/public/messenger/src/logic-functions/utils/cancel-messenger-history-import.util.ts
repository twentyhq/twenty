import { getMessengerHistoryImportState } from 'src/logic-functions/utils/get-messenger-history-import-state.util';
import { finishMessengerHistoryImport } from 'src/logic-functions/utils/refresh-messenger-history-import-state.util';

export const cancelMessengerHistoryImport = async (
  connectedAccountId: string,
): Promise<void> => {
  const state = await getMessengerHistoryImportState(connectedAccountId);

  if (state?.status !== 'IMPORTING') {
    return;
  }

  await finishMessengerHistoryImport({
    connectedAccountId,
    state: {
      ...state,
      status: 'CANCELLED',
      finishedAt: new Date().toISOString(),
    },
  });
};
