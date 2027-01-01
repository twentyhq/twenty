import { GOOGLE_CHAT_SENT_MESSAGE_KV_KEY_PREFIX } from 'src/logic-functions/constants/google-chat-sent-message-kv-key-prefix';

export const buildGoogleChatSentMessageKvKey = (messageName: string) =>
  `${GOOGLE_CHAT_SENT_MESSAGE_KV_KEY_PREFIX}:${messageName}`;
