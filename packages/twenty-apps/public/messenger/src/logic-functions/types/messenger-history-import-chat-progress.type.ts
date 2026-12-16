import { type MessengerHistoryImportChatJob } from 'src/logic-functions/types/messenger-history-import-chat-job.type';
import { type MessengerHistoryImportState } from 'src/types/messenger-history-import-state.type';
import { type UnipileChat } from 'src/unipile/types/unipile-chat.type';

export type MessengerHistoryImportChatProgress = {
  status: 'PENDING' | 'IMPORTING' | 'IMPORTED' | 'SKIPPED' | 'FAILED';
  chat?: UnipileChat;
  job?: MessengerHistoryImportChatJob;
  resumeAt?: string;
  recoveryCount?: number;
  error?: MessengerHistoryImportState['error'];
};
