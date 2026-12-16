import { type InstagramHistoryImportErrorCode } from 'src/types/instagram-history-import-error-code.type';
import { type InstagramImportPolicy } from 'src/types/instagram-import-policy.type';

export type InstagramHistoryImportState = {
  runId: string;
  importPolicy: InstagramImportPolicy;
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
  error?: { code: InstagramHistoryImportErrorCode; message: string };
};
