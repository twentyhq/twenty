import { isNonEmptyString } from '@sniptt/guards';

import { getInstagramChatCounterparts } from 'src/logic-functions/utils/get-instagram-chat-counterparts.util';
import { getInstagramUserName } from 'src/logic-functions/utils/get-instagram-user-name.util';
import { isInstagramGroupChat } from 'src/logic-functions/utils/is-instagram-group-chat.util';
import { type UnipileChat } from 'src/unipile/types/unipile-chat.type';

const NAMED_PARTICIPANT_COUNT = 2;

export const buildInstagramChatSubject = (
  chat: UnipileChat,
): string | undefined => {
  const counterpartNames = getInstagramChatCounterparts(chat)
    .map(getInstagramUserName)
    .filter(isNonEmptyString);

  if (!isInstagramGroupChat(chat)) {
    return counterpartNames[0] ?? (chat.name?.trim() || undefined);
  }

  if (isNonEmptyString(chat.name?.trim())) {
    return chat.name.trim();
  }

  if (counterpartNames.length === 0) {
    return undefined;
  }

  const namedParticipants = counterpartNames
    .slice(0, NAMED_PARTICIPANT_COUNT)
    .join(', ');
  const otherParticipantCount =
    counterpartNames.length - NAMED_PARTICIPANT_COUNT;

  return otherParticipantCount > 0
    ? `${namedParticipants} +${otherParticipantCount}`
    : namedParticipants;
};
