import { type TelegramHistoryImportState } from 'src/types/telegram-history-import-state.type';

export type TelegramPlanHistoryImportJobPayload = {
  connectedAccountId: string;
  runId: string;
  continuationIndex?: number;
  initialState?: TelegramHistoryImportState;
};
