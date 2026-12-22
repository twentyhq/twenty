import { isNonEmptyString } from '@sniptt/guards';
import { kv } from 'twenty-sdk/logic-function';

import { GOOGLE_CHAT_MESSAGE_TAG_KV_KEY } from 'src/logic-functions/constants/google-chat-message-tag-kv-key';

export const readGoogleChatMessageTag = async (): Promise<
  string | undefined
> => {
  const messageTag = await kv.get<string>(GOOGLE_CHAT_MESSAGE_TAG_KV_KEY);

  return isNonEmptyString(messageTag) ? messageTag : undefined;
};
