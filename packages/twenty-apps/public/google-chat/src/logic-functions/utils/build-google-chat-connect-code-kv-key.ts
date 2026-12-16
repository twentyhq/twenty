import { GOOGLE_CHAT_CONNECT_CODE_KV_KEY_PREFIX } from 'src/logic-functions/constants/google-chat-connect-code-kv-key-prefix';

export const buildGoogleChatConnectCodeKvKey = (connectCode: string) =>
  `${GOOGLE_CHAT_CONNECT_CODE_KV_KEY_PREFIX}:${connectCode}`;
