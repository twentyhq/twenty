import { type GoogleChatEvent } from 'src/logic-functions/types/google-chat-event.type';

export type GoogleChatEventsDispatchPayload = {
  event: GoogleChatEvent;
  connectCode?: string;
};
