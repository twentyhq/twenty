import { isDefined } from 'twenty-sdk/utils';

import { getGoogleChatAccessTokenOrThrow } from 'src/logic-functions/utils/get-google-chat-access-token-or-throw';
import { getGoogleChatCredentialsOrThrow } from 'src/logic-functions/utils/get-google-chat-credentials-or-throw';
import { readGoogleChatKnownSpaces } from 'src/logic-functions/utils/read-google-chat-known-spaces';

const MESSAGE_NAME_PATTERN = /^(spaces\/[^/]+)\/messages\/[^/]+$/;

export const getReachableGoogleChatMessageAccessTokenOrThrow = async (
  messageName: string,
): Promise<string> => {
  const spaceName = MESSAGE_NAME_PATTERN.exec(messageName)?.[1];
  const knownSpaces = isDefined(spaceName)
    ? await readGoogleChatKnownSpaces()
    : [];

  if (!knownSpaces.some((knownSpace) => knownSpace.spaceName === spaceName)) {
    throw new Error(
      `No message matches "${messageName}". Use the messageName returned by a Send Google Chat Message step.`,
    );
  }

  return getGoogleChatAccessTokenOrThrow(getGoogleChatCredentialsOrThrow());
};
