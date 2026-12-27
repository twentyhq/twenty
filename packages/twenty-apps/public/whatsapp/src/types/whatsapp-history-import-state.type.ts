import { type WhatsappHistoryImportErrorCode } from 'src/types/whatsapp-history-import-error-code.type';
import { type WhatsappImportPolicy } from 'src/types/whatsapp-import-policy.type';

export type WhatsappHistoryImportState = {
  runId: string;
  importPolicy: WhatsappImportPolicy;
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
  error?: { code: WhatsappHistoryImportErrorCode; message: string };
};
