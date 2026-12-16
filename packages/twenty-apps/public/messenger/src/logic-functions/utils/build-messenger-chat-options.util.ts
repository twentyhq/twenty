import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { buildMessengerChatSubject } from 'src/logic-functions/utils/build-messenger-chat-subject.util';
import { getMessengerChatCounterparts } from 'src/logic-functions/utils/get-messenger-chat-counterparts.util';
import { getMessengerProfileHandle } from 'src/logic-functions/utils/get-messenger-profile-handle.util';
import { isMessengerGroupChat } from 'src/logic-functions/utils/is-messenger-group-chat.util';
import { type MessengerChatOption } from 'src/types/messenger-chat-option.type';
import { type UnipileChat } from 'src/unipile/types/unipile-chat.type';
import { formatMessengerHandle } from 'src/utils/format-messenger-handle.util';

const getCounterpartProfileHandle = (chat: UnipileChat): string | undefined => {
  const [counterpart] = getMessengerChatCounterparts(chat);

  return isDefined(counterpart) && !isMessengerGroupChat(chat)
    ? getMessengerProfileHandle(counterpart)
    : undefined;
};

// Expects the chats most recent first: an option keeps the name and date of its latest chat
export const buildMessengerChatOptions = (
  chats: UnipileChat[],
): MessengerChatOption[] => {
  const optionByKey = new Map<string, MessengerChatOption>();

  for (const chat of chats) {
    const profileHandle = getCounterpartProfileHandle(chat);
    const key = profileHandle ?? chat.id;
    const option = optionByKey.get(key);

    if (isDefined(option)) {
      option.chatIds.push(chat.id);

      continue;
    }

    const subject = buildMessengerChatSubject(chat);

    optionByKey.set(key, {
      id: chat.id,
      chatIds: [chat.id],
      name: isNonEmptyString(subject)
        ? subject
        : isDefined(profileHandle)
          ? formatMessengerHandle(profileHandle)
          : chat.id,
      isGroup: isMessengerGroupChat(chat),
      lastMessageAt: chat.last_message_timestamp,
    });
  }

  return [...optionByKey.values()];
};
