import { type TelegramImportChatContactsJobPayload } from 'src/logic-functions/types/telegram-import-chat-contacts-job-payload.type';
import { type TelegramImportChatMessagesJobPayload } from 'src/logic-functions/types/telegram-import-chat-messages-job-payload.type';

export type TelegramHistoryImportChatJob =
  | { kind: 'CONTACTS'; payload: TelegramImportChatContactsJobPayload }
  | { kind: 'MESSAGES'; payload: TelegramImportChatMessagesJobPayload };
