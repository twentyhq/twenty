import { type InstagramHistoryImportErrorCode } from 'src/types/instagram-history-import-error-code.type';
import { type InstagramImportPolicy } from 'src/types/instagram-import-policy.type';

export type InstagramHistoryImportState = {
  runId: string;
  importPolicy: InstagramImportPolicy;
  conversationLimit: number;
  status: 'IMPORTING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  importedConversationCount: number;
  processedConversationCount: number;
  totalConversationCount?: number;
  startedAt: string;
  listingStartedAt?: string;
  resumeAt?: string;
  finishedAt?: string;
  error?: { code: InstagramHistoryImportErrorCode; message: string };
};
