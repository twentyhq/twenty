import { type InstagramHistoryImportState } from 'src/types/instagram-history-import-state.type';

export type InstagramPlanHistoryImportJobPayload = {
  connectedAccountId: string;
  runId: string;
  continuationIndex?: number;
  initialState?: InstagramHistoryImportState;
};
