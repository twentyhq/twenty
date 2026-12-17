import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { buildInstagramChatSubject } from 'src/logic-functions/utils/build-instagram-chat-subject.util';
import { getInstagramChatCounterparts } from 'src/logic-functions/utils/get-instagram-chat-counterparts.util';
import { getInstagramProfileHandle } from 'src/logic-functions/utils/get-instagram-profile-handle.util';
import { isInstagramGroupChat } from 'src/logic-functions/utils/is-instagram-group-chat.util';
import { type InstagramChatOption } from 'src/types/instagram-chat-option.type';
import { type UnipileChat } from 'src/unipile/types/unipile-chat.type';
import { formatInstagramHandle } from 'src/utils/format-instagram-handle.util';

const getCounterpartProfileHandle = (chat: UnipileChat): string | undefined => {
  const [counterpart] = getInstagramChatCounterparts(chat);

  return isDefined(counterpart) && !isInstagramGroupChat(chat)
    ? getInstagramProfileHandle(counterpart)
    : undefined;
};

// Expects the chats most recent first: an option keeps the name and date of its latest chat
export const buildInstagramChatOptions = (
  chats: UnipileChat[],
): InstagramChatOption[] => {
  const optionByKey = new Map<string, InstagramChatOption>();

  for (const chat of chats) {
    const profileHandle = getCounterpartProfileHandle(chat);
    const key = profileHandle ?? chat.id;
    const option = optionByKey.get(key);

    if (isDefined(option)) {
      option.chatIds.push(chat.id);

      continue;
    }

    const subject = buildInstagramChatSubject(chat);

    optionByKey.set(key, {
      id: chat.id,
      chatIds: [chat.id],
      name: isNonEmptyString(subject)
        ? subject
        : isDefined(profileHandle)
          ? formatInstagramHandle(profileHandle)
          : chat.id,
      isGroup: isInstagramGroupChat(chat),
      lastMessageAt: chat.last_message_timestamp,
    });
  }

  return [...optionByKey.values()];
};
