import { type InstagramHistoryImportChatJob } from 'src/logic-functions/types/instagram-history-import-chat-job.type';
import { type InstagramHistoryImportState } from 'src/types/instagram-history-import-state.type';
import { type UnipileChat } from 'src/unipile/types/unipile-chat.type';

export type InstagramHistoryImportChatProgress = {
  status: 'PENDING' | 'IMPORTING' | 'IMPORTED' | 'SKIPPED' | 'FAILED';
  chat?: UnipileChat;
  job?: InstagramHistoryImportChatJob;
  resumeAt?: string;
  recoveryCount?: number;
  error?: InstagramHistoryImportState['error'];
};
