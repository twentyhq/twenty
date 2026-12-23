import { GOOGLE_CHAT_STOPPED_STREAM_KV_KEY_PREFIX } from 'src/logic-functions/constants/google-chat-stopped-stream-kv-key-prefix';

export const buildGoogleChatStoppedStreamKvKey = (streamMessageName: string) =>
  `${GOOGLE_CHAT_STOPPED_STREAM_KV_KEY_PREFIX}:${streamMessageName}`;
