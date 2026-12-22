import { randomBytes } from 'node:crypto';

import { kv } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { GOOGLE_CHAT_MESSAGE_TAG_KV_KEY } from 'src/logic-functions/constants/google-chat-message-tag-kv-key';
import { readGoogleChatMessageTag } from 'src/logic-functions/utils/read-google-chat-message-tag';

export const getOrCreateGoogleChatMessageTag = async (): Promise<string> => {
  const existingMessageTag = await readGoogleChatMessageTag();

  if (isDefined(existingMessageTag)) {
    return existingMessageTag;
  }

  const messageTag = randomBytes(8).toString('hex');

  await kv.set(GOOGLE_CHAT_MESSAGE_TAG_KV_KEY, messageTag);

  return messageTag;
};
