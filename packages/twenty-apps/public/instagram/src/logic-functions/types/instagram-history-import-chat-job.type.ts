import { type InstagramImportChatContactsJobPayload } from 'src/logic-functions/types/instagram-import-chat-contacts-job-payload.type';
import { type InstagramImportChatMessagesJobPayload } from 'src/logic-functions/types/instagram-import-chat-messages-job-payload.type';

export type InstagramHistoryImportChatJob =
  | { kind: 'CONTACTS'; payload: InstagramImportChatContactsJobPayload }
  | { kind: 'MESSAGES'; payload: InstagramImportChatMessagesJobPayload };
