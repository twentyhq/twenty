import { isDefined } from 'twenty-sdk/utils';

import { type MessengerImportChatMessagesJobPayload } from 'src/logic-functions/types/messenger-import-chat-messages-job-payload.type';
import { type MessengerCounterpart } from 'src/logic-functions/types/messenger-counterpart.type';
import { getNextMessengerChatMessagesPage } from 'src/logic-functions/utils/get-next-messenger-chat-messages-page.util';
import { mapMessengerMessages } from 'src/logic-functions/utils/map-messenger-messages.util';
import { listUnipileChatMessagesPage } from 'src/unipile/utils/list-unipile-chat-messages-page.util';

type MessengerChatMessagesPagePosition = Pick<
  MessengerImportChatMessagesJobPayload,
  'cursor' | 'offset' | 'oldestMessage' | 'repeatedPageCount'
>;

export const hasMessengerUserSentMessage = async ({
  accountId,
  chatId,
  channelHandle,
  counterparts,
  deadlineAtMs,
}: {
  accountId: string;
  chatId: string;
  channelHandle: string;
  counterparts: MessengerCounterpart[];
  deadlineAtMs: number;
}): Promise<boolean> => {
  let position: MessengerChatMessagesPagePosition | null = {};

  while (isDefined(position)) {
    if (Date.now() >= deadlineAtMs) {
      console.warn(
        `[messenger] chat ${chatId}: no message sent by the member found before the deadline`,
      );

      return false;
    }

    const page = await listUnipileChatMessagesPage({
      accountId,
      chatId,
      cursor: position.cursor,
      offset: position.offset,
    });

    if (
      mapMessengerMessages({
        messages: page.items,
        channelHandle,
        counterparts,
      }).some(({ message }) => message.is_sender)
    ) {
      return true;
    }

    position = getNextMessengerChatMessagesPage({ ...position, page });
  }

  return false;
};
