import { isArray } from '@sniptt/guards';
import { kv } from 'twenty-sdk/logic-function';

import { GOOGLE_CHAT_KNOWN_SPACES_KV_KEY } from 'src/logic-functions/constants/google-chat-known-spaces-kv-key';
import { type GoogleChatKnownSpace } from 'src/logic-functions/types/google-chat-known-space.type';

export const rememberGoogleChatSpace = async (
  space: GoogleChatKnownSpace,
): Promise<void> => {
  const storedSpaces = await kv.get<GoogleChatKnownSpace[]>(
    GOOGLE_CHAT_KNOWN_SPACES_KV_KEY,
  );
  const knownSpaces = isArray(storedSpaces) ? storedSpaces : [];

  if (
    knownSpaces.some(
      (knownSpace) =>
        knownSpace.spaceName === space.spaceName &&
        knownSpace.displayName === space.displayName &&
        knownSpace.domainId === space.domainId,
    )
  ) {
    return;
  }

  await kv.set(GOOGLE_CHAT_KNOWN_SPACES_KV_KEY, [
    ...knownSpaces.filter(
      (knownSpace) => knownSpace.spaceName !== space.spaceName,
    ),
    space,
  ]);
};
