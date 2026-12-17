import { type MessengerHistoryImportState } from 'src/types/messenger-history-import-state.type';

export type MessengerPlanHistoryImportJobPayload = {
  connectedAccountId: string;
  runId: string;
  continuationIndex?: number;
  initialState?: MessengerHistoryImportState;
};
