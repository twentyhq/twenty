import { isDefined } from 'twenty-sdk/utils';

import { buildGoogleChatMessageIdPrefix } from 'src/logic-functions/utils/build-google-chat-message-id-prefix';
import { getGoogleChatAccessTokenOrThrow } from 'src/logic-functions/utils/get-google-chat-access-token-or-throw';
import { getGoogleChatCredentialsOrThrow } from 'src/logic-functions/utils/get-google-chat-credentials-or-throw';
import { readGoogleChatKnownSpaces } from 'src/logic-functions/utils/read-google-chat-known-spaces';
import { readGoogleChatMessageTag } from 'src/logic-functions/utils/read-google-chat-message-tag';

const MESSAGE_NAME_PATTERN = /^(spaces\/[^/]+)\/messages\/([^/]+)$/;

export const getReachableGoogleChatMessageAccessTokenOrThrow = async (
  messageName: string,
): Promise<string> => {
  const [, spaceName, messageId] = MESSAGE_NAME_PATTERN.exec(messageName) ?? [];
  const messageTag = isDefined(messageId)
    ? await readGoogleChatMessageTag()
    : undefined;
  const wasSentByThisWorkspace =
    isDefined(messageId) &&
    isDefined(messageTag) &&
    messageId.startsWith(buildGoogleChatMessageIdPrefix(messageTag));
  const knownSpaces = wasSentByThisWorkspace
    ? await readGoogleChatKnownSpaces()
    : [];

  if (!knownSpaces.some((knownSpace) => knownSpace.spaceName === spaceName)) {
    throw new Error(
      `No message matches "${messageName}". Use the messageName returned by a Send Google Chat Message step of this workspace.`,
    );
  }

  return getGoogleChatAccessTokenOrThrow(getGoogleChatCredentialsOrThrow());
};
