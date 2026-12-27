import { isArray } from '@sniptt/guards';
import { kv } from 'twenty-sdk/logic-function';

import { GOOGLE_CHAT_KNOWN_SPACES_KV_KEY } from 'src/logic-functions/constants/google-chat-known-spaces-kv-key';
import { type GoogleChatKnownSpace } from 'src/logic-functions/types/google-chat-known-space.type';

export const forgetGoogleChatSpace = async (
  spaceName: string,
): Promise<void> => {
  const storedSpaces = await kv.get<GoogleChatKnownSpace[]>(
    GOOGLE_CHAT_KNOWN_SPACES_KV_KEY,
  );

  if (
    !isArray(storedSpaces) ||
    !storedSpaces.some((knownSpace) => knownSpace.spaceName === spaceName)
  ) {
    return;
  }

  await kv.set(
    GOOGLE_CHAT_KNOWN_SPACES_KV_KEY,
    storedSpaces.filter((knownSpace) => knownSpace.spaceName !== spaceName),
  );
};
