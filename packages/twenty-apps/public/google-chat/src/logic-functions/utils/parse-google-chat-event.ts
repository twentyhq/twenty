import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { GOOGLE_CHAT_DIRECT_MESSAGE_SPACE_TYPE } from 'src/logic-functions/constants/google-chat-direct-message-space-type';
import { GOOGLE_CHAT_HUMAN_USER_TYPE } from 'src/logic-functions/constants/google-chat-human-user-type';
import { type GoogleChatEvent } from 'src/logic-functions/types/google-chat-event.type';
import { type GoogleChatMessage } from 'src/logic-functions/types/google-chat-message.type';
import { type GoogleChatInboundEvent } from 'src/logic-functions/types/google-chat-inbound-event.type';
import { type GoogleChatSender } from 'src/logic-functions/types/google-chat-sender.type';
import { type GoogleChatSpace } from 'src/logic-functions/types/google-chat-space.type';
import { parseGoogleChatAttachments } from 'src/logic-functions/utils/parse-google-chat-attachments';
import { toOptionalString } from 'src/logic-functions/utils/to-optional-string';

const parseSender = (
  event: GoogleChatEvent | undefined,
): GoogleChatSender | undefined => {
  const user = event?.chat?.user;

  if (
    !isNonEmptyString(user?.name) ||
    user.type !== GOOGLE_CHAT_HUMAN_USER_TYPE
  ) {
    return undefined;
  }

  return {
    googleChatUserId: user.name,
    displayName: user.displayName ?? '',
    email: toOptionalString(user.email),
    domainId: toOptionalString(user.domainId),
  };
};

const isDirectMessageSpace = (space: GoogleChatSpace | undefined) =>
  space?.spaceType === GOOGLE_CHAT_DIRECT_MESSAGE_SPACE_TYPE;

const mentionsApp = (
  message: Pick<GoogleChatMessage, 'annotations' | 'argumentText' | 'text'>,
) =>
  (message.annotations ?? []).some(
    (annotation) =>
      annotation.type === 'USER_MENTION' &&
      annotation.userMention?.user?.type === 'BOT',
  ) ||
  (isDefined(message.argumentText) &&
    message.argumentText.trim() !== (message.text ?? '').trim());

export const parseGoogleChatEvent = (
  event: GoogleChatEvent | undefined,
): GoogleChatInboundEvent | undefined => {
  const sender = parseSender(event);

  if (!isDefined(sender)) {
    return undefined;
  }

  const messagePayload = event?.chat?.messagePayload;
  const message = messagePayload?.message;

  if (isDefined(message)) {
    const space = message.space ?? messagePayload?.space;

    if (!isNonEmptyString(message.name) || !isNonEmptyString(space?.name)) {
      return undefined;
    }

    const isDirectMessage = isDirectMessageSpace(space);

    return {
      kind: 'MESSAGE',
      sender,
      replyTarget: {
        spaceName: space.name,
        // A direct message has one thread per message, so replying in it would hide the answer
        threadName: isDirectMessage
          ? undefined
          : toOptionalString(message.thread?.name),
      },
      spaceDisplayName: toOptionalString(space.displayName),
      messageName: message.name,
      text: (message.argumentText ?? message.text ?? '').trim(),
      isDirectMessage,
      attachments: parseGoogleChatAttachments(message.attachment),
      linkPreviewUrl:
        isDirectMessage || mentionsApp(message)
          ? undefined
          : toOptionalString(message.matchedUrl?.url),
    };
  }

  const addedToSpace = event?.chat?.addedToSpacePayload?.space;

  if (isNonEmptyString(addedToSpace?.name)) {
    return {
      kind: 'ADDED_TO_SPACE',
      sender,
      replyTarget: { spaceName: addedToSpace.name, threadName: undefined },
      spaceDisplayName: toOptionalString(addedToSpace.displayName),
      isDirectMessage: isDirectMessageSpace(addedToSpace),
    };
  }

  const removedFromSpace = event?.chat?.removedFromSpacePayload?.space;

  if (isNonEmptyString(removedFromSpace?.name)) {
    return {
      kind: 'REMOVED_FROM_SPACE',
      sender,
      spaceName: removedFromSpace.name,
    };
  }

  const stoppedStreamMessageName =
    event?.chat?.systemCommandPayload?.systemCommandMetadata?.cancelStream
      ?.streamMessage;

  if (isNonEmptyString(stoppedStreamMessageName)) {
    return {
      kind: 'STREAM_STOPPED',
      sender,
      streamMessageName: stoppedStreamMessageName,
    };
  }

  return undefined;
};
