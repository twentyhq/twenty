import { getInstagramHistoryImportState } from 'src/logic-functions/utils/get-instagram-history-import-state.util';
import { finishInstagramHistoryImport } from 'src/logic-functions/utils/refresh-instagram-history-import-state.util';

export const cancelInstagramHistoryImport = async (
  connectedAccountId: string,
): Promise<void> => {
  const state = await getInstagramHistoryImportState(connectedAccountId);

  if (state?.status !== 'IMPORTING') {
    return;
  }

  await finishInstagramHistoryImport({
    connectedAccountId,
    state: {
      ...state,
      status: 'CANCELLED',
      finishedAt: new Date().toISOString(),
    },
  });
};
