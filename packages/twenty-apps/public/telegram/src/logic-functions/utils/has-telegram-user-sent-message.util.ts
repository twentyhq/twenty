import { isDefined } from 'twenty-sdk/utils';

import { type TelegramCounterpart } from 'src/logic-functions/types/telegram-counterpart.type';
import { getNextTelegramChatMessagesPage } from 'src/logic-functions/utils/get-next-telegram-chat-messages-page.util';
import { mapTelegramMessages } from 'src/logic-functions/utils/map-telegram-messages.util';
import { listUnipileChatMessagesPage } from 'src/unipile/utils/list-unipile-chat-messages-page.util';

export const hasTelegramUserSentMessage = async ({
  unipileAccountId,
  chatId,
  channelHandle,
  counterparts,
  deadlineAtMs,
}: {
  unipileAccountId: string;
  chatId: string;
  channelHandle: string;
  counterparts: TelegramCounterpart[];
  deadlineAtMs: number;
}): Promise<boolean> => {
  let pagePosition: Omit<
    Parameters<typeof getNextTelegramChatMessagesPage>[0],
    'page'
  > = {};

  while (Date.now() < deadlineAtMs) {
    const page = await listUnipileChatMessagesPage({
      accountId: unipileAccountId,
      chatId,
      cursor: pagePosition.cursor,
      offset: pagePosition.offset,
    });

    const hasSentMessage = mapTelegramMessages({
      messages: page.items,
      channelHandle,
      counterparts,
    }).some(({ message }) => message.is_sender);

    if (hasSentMessage) {
      return true;
    }

    const nextPagePosition = getNextTelegramChatMessagesPage({
      ...pagePosition,
      page,
    });

    if (!isDefined(nextPagePosition)) {
      return false;
    }

    pagePosition = nextPagePosition;
  }

  console.warn(
    `[telegram] conversation ${chatId}: ran out of time looking for a message the member sent`,
  );

  return false;
};
