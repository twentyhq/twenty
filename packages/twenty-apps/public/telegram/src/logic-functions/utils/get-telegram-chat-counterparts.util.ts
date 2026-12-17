import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { type UnipileChat } from 'src/unipile/types/unipile-chat.type';
import { type UnipileUser } from 'src/unipile/types/unipile-user.type';

export const getTelegramChatCounterparts = (
  chat: UnipileChat,
): UnipileUser[] => {
  if (isDefined(chat.user)) {
    return [chat.user];
  }

  if (!chat.is_group && isNonEmptyString(chat.user_id)) {
    return [{ id: chat.user_id, display_name: chat.name }];
  }

  return (chat.participants ?? [])
    .filter((participant) => !participant.is_self)
    .map((participant) => participant.user);
};
