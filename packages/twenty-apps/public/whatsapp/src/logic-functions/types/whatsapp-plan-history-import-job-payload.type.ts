import { type WhatsappHistoryImportState } from 'src/types/whatsapp-history-import-state.type';

export type WhatsappPlanHistoryImportJobPayload = {
  connectedAccountId: string;
  runId: string;
  continuationIndex?: number;
  initialState?: WhatsappHistoryImportState;
};
