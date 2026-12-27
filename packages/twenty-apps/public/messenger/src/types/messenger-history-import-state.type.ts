import { type MessengerHistoryImportErrorCode } from 'src/types/messenger-history-import-error-code.type';
import { type MessengerImportPolicy } from 'src/types/messenger-import-policy.type';

export type MessengerHistoryImportState = {
  runId: string;
  importPolicy: MessengerImportPolicy;
  conversationLimit: number;
  status:
    'IMPORTING' | 'COMPLETED' | 'PARTIALLY_FAILED' | 'FAILED' | 'CANCELLED';
  importedConversationCount: number;
  processedConversationCount: number;
  failedConversationCount?: number;
  totalConversationCount?: number;
  startedAt: string;
  listingStartedAt?: string;
  resumeAt?: string;
  finishedAt?: string;
  error?: { code: MessengerHistoryImportErrorCode; message: string };
};
