import { type TelegramHistoryImportChatJob } from 'src/logic-functions/types/telegram-history-import-chat-job.type';
import { type TelegramHistoryImportState } from 'src/types/telegram-history-import-state.type';
import { type UnipileChat } from 'src/unipile/types/unipile-chat.type';

export type TelegramHistoryImportChatProgress = {
  status: 'PENDING' | 'IMPORTING' | 'IMPORTED' | 'SKIPPED' | 'FAILED';
  chat?: UnipileChat;
  job?: TelegramHistoryImportChatJob;
  resumeAt?: string;
  recoveryCount?: number;
  error?: TelegramHistoryImportState['error'];
};
