import { isDefined } from 'twenty-sdk/utils';

import { getMessengerChatCounterparts } from 'src/logic-functions/utils/get-messenger-chat-counterparts.util';
import { isMessengerChatSelected } from 'src/logic-functions/utils/is-messenger-chat-selected.util';
import { isMessengerGroupChat } from 'src/logic-functions/utils/is-messenger-group-chat.util';
import { type MessengerSettings } from 'src/types/messenger-settings.type';
import { type UnipileChat } from 'src/unipile/types/unipile-chat.type';
import { getUnipileChat } from 'src/unipile/utils/get-unipile-chat.util';
import { listUnipileUserChatIds } from 'src/unipile/utils/list-unipile-user-chat-ids.util';

// Unipile can give a webhook a different chat id than the API for one Facebook conversation,
// so the chat is returned under the id the member selected, which also keeps it in one thread
export const resolveMessengerWebhookChat = async ({
  unipileAccountId,
  settings,
  chatId,
  deadlineAtMs,
}: {
  unipileAccountId: string;
  settings: Pick<MessengerSettings, 'importPolicy' | 'selectedChats'>;
  chatId: string;
  deadlineAtMs?: number;
}): Promise<UnipileChat | undefined> => {
  const chat = await getUnipileChat({
    accountId: unipileAccountId,
    chatId,
    deadlineAtMs,
  });

  if (settings.importPolicy !== 'SELECTED') {
    return chat;
  }

  const isSelected = (candidateChatId: string) =>
    isMessengerChatSelected({ settings, chatId: candidateChatId });
  const directlySelectedChatId = [chatId, chat.id].find(isSelected);

  if (isDefined(directlySelectedChatId)) {
    return { ...chat, id: directlySelectedChatId };
  }

  const [counterpart, ...otherCounterparts] =
    getMessengerChatCounterparts(chat);

  if (
    isMessengerGroupChat(chat) ||
    !isDefined(counterpart) ||
    otherCounterparts.length > 0
  ) {
    return undefined;
  }

  const counterpartChatIds = await listUnipileUserChatIds({
    accountId: unipileAccountId,
    userId: counterpart.id,
    deadlineAtMs,
  });
  const selectedChatId = counterpartChatIds.find(isSelected);

  return isDefined(selectedChatId)
    ? { ...chat, id: selectedChatId }
    : undefined;
};
