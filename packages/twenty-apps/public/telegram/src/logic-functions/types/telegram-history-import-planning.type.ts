import { type TelegramHistoryImportState } from 'src/types/telegram-history-import-state.type';

export type TelegramHistoryImportPlanning = {
  chatIds?: string[];
  listingStartedAt?: string;
  planJobId?: string;
  resumeAt?: string;
  error?: TelegramHistoryImportState['error'];
};
