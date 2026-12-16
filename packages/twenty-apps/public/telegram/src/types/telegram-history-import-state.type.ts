import { type TelegramHistoryImportErrorCode } from 'src/types/telegram-history-import-error-code.type';
import { type TelegramImportPolicy } from 'src/types/telegram-import-policy.type';

export type TelegramHistoryImportState = {
  runId: string;
  importPolicy: TelegramImportPolicy;
  conversationLimit: number;
  status: 'IMPORTING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  importedConversationCount: number;
  processedConversationCount: number;
  totalConversationCount?: number;
  startedAt: string;
  listingStartedAt?: string;
  resumeAt?: string;
  finishedAt?: string;
  error?: { code: TelegramHistoryImportErrorCode; message: string };
};
