import { isNonEmptyString } from '@sniptt/guards';

import { getTelegramChatCounterparts } from 'src/logic-functions/utils/get-telegram-chat-counterparts.util';
import { getTelegramUserName } from 'src/logic-functions/utils/get-telegram-user-name.util';
import { isTelegramGroupChat } from 'src/logic-functions/utils/is-telegram-group-chat.util';
import { type UnipileChat } from 'src/unipile/types/unipile-chat.type';

const NAMED_PARTICIPANT_COUNT = 2;

export const buildTelegramChatSubject = (
  chat: UnipileChat,
): string | undefined => {
  const counterpartNames = getTelegramChatCounterparts(chat)
    .map(getTelegramUserName)
    .filter(isNonEmptyString);

  if (!isTelegramGroupChat(chat)) {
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
