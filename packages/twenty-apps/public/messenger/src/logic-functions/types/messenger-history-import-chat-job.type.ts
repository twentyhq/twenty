import { type MessengerImportChatContactsJobPayload } from 'src/logic-functions/types/messenger-import-chat-contacts-job-payload.type';
import { type MessengerImportChatMessagesJobPayload } from 'src/logic-functions/types/messenger-import-chat-messages-job-payload.type';

export type MessengerHistoryImportChatJob =
  | { kind: 'CONTACTS'; payload: MessengerImportChatContactsJobPayload }
  | { kind: 'MESSAGES'; payload: MessengerImportChatMessagesJobPayload };
