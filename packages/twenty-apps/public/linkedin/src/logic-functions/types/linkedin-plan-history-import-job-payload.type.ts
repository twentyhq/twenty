import { type LinkedinHistoryImportState } from 'src/types/linkedin-history-import-state.type';

export type LinkedinPlanHistoryImportJobPayload = {
  connectedAccountId: string;
  runId: string;
  continuationIndex?: number;
  initialState?: LinkedinHistoryImportState;
};
