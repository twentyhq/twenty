import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { buildTelegramChatSubject } from 'src/logic-functions/utils/build-telegram-chat-subject.util';
import { getTelegramChatCounterparts } from 'src/logic-functions/utils/get-telegram-chat-counterparts.util';
import { getTelegramHandle } from 'src/logic-functions/utils/get-telegram-handle.util';
import { isTelegramGroupChat } from 'src/logic-functions/utils/is-telegram-group-chat.util';
import { type TelegramChatOption } from 'src/types/telegram-chat-option.type';
import { type UnipileChat } from 'src/unipile/types/unipile-chat.type';
import { parseUnipileTimestamp } from 'src/unipile/utils/parse-unipile-timestamp.util';

const getCounterpartTelegramHandle = (
  chat: UnipileChat,
): string | undefined => {
  const [counterpart] = getTelegramChatCounterparts(chat);

  return isDefined(counterpart) && !isTelegramGroupChat(chat)
    ? getTelegramHandle(counterpart)
    : undefined;
};

// Expects the chats most recent first: an option keeps the name and date of its latest chat
export const buildTelegramChatOptions = (
  chats: UnipileChat[],
): TelegramChatOption[] => {
  const optionByKey = new Map<string, TelegramChatOption>();

  for (const chat of chats) {
    const counterpartHandle = getCounterpartTelegramHandle(chat);
    const key = counterpartHandle ?? chat.id;
    const option = optionByKey.get(key);

    if (isDefined(option)) {
      option.chatIds.push(chat.id);

      continue;
    }

    const subject = buildTelegramChatSubject(chat);

    const lastMessageAtMs = parseUnipileTimestamp(chat.last_message_timestamp);

    optionByKey.set(key, {
      id: chat.id,
      chatIds: [chat.id],
      name: isNonEmptyString(subject)
        ? subject
        : (counterpartHandle ?? chat.id),
      isGroup: isTelegramGroupChat(chat),
      ...(isDefined(lastMessageAtMs)
        ? { lastMessageAt: new Date(lastMessageAtMs).toISOString() }
        : {}),
    });
  }

  return [...optionByKey.values()];
};
