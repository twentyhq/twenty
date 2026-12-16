import { type InstagramHistoryImportState } from 'src/types/instagram-history-import-state.type';
import { getInstagramHistoryImportState } from 'src/logic-functions/utils/get-instagram-history-import-state.util';

export const getActiveInstagramHistoryImportState = async ({
  connectedAccountId,
  runId,
}: {
  connectedAccountId: string;
  runId: string;
}): Promise<InstagramHistoryImportState | null> => {
  const state = await getInstagramHistoryImportState(connectedAccountId);

  return state?.runId === runId && state.status === 'IMPORTING' ? state : null;
};
