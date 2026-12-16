import { type LinkedinHistoryImportErrorCode } from 'src/types/linkedin-history-import-error-code.type';
import { type LinkedinImportPolicy } from 'src/types/linkedin-import-policy.type';

export type LinkedinHistoryImportState = {
  runId: string;
  importPolicy: LinkedinImportPolicy;
  conversationLimit?: number;
  status:
    'IMPORTING' | 'COMPLETED' | 'PARTIALLY_FAILED' | 'FAILED' | 'CANCELLED';
  importedConversationCount: number;
  processedConversationCount: number;
  failedConversationCount?: number;
  totalConversationCount?: number;
  startedAt: string;
  resumeAt?: string;
  finishedAt?: string;
  error?: { code: LinkedinHistoryImportErrorCode; message: string };
};
