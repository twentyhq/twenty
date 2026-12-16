import { kv } from 'twenty-sdk/logic-function';

import { GOOGLE_CHAT_KNOWN_SPACES_KV_KEY } from 'src/logic-functions/constants/google-chat-known-spaces-kv-key';
import { type GoogleChatKnownSpace } from 'src/logic-functions/types/google-chat-known-space.type';
import { readGoogleChatKnownSpaces } from 'src/logic-functions/utils/read-google-chat-known-spaces';

export const rememberGoogleChatSpace = async (
  space: GoogleChatKnownSpace,
): Promise<void> => {
  const knownSpaces = await readGoogleChatKnownSpaces();

  if (
    knownSpaces.some(
      (knownSpace) =>
        knownSpace.spaceName === space.spaceName &&
        knownSpace.displayName === space.displayName,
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
