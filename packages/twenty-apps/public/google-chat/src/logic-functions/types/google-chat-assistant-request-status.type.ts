import { type GOOGLE_CHAT_ASSISTANT_REQUEST_STATUS } from 'src/logic-functions/constants/google-chat-assistant-request-status';

export type GoogleChatAssistantRequestStatus =
  (typeof GOOGLE_CHAT_ASSISTANT_REQUEST_STATUS)[keyof typeof GOOGLE_CHAT_ASSISTANT_REQUEST_STATUS];
