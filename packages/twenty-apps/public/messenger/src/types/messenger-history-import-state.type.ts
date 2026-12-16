import { type MessengerHistoryImportErrorCode } from 'src/types/messenger-history-import-error-code.type';
import { type MessengerImportPolicy } from 'src/types/messenger-import-policy.type';

export type MessengerHistoryImportState = {
  runId: string;
  importPolicy: MessengerImportPolicy;
  conversationLimit: number;
  status: 'IMPORTING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  importedConversationCount: number;
  processedConversationCount: number;
  totalConversationCount?: number;
  startedAt: string;
  listingStartedAt?: string;
  resumeAt?: string;
  finishedAt?: string;
  error?: { code: MessengerHistoryImportErrorCode; message: string };
};
