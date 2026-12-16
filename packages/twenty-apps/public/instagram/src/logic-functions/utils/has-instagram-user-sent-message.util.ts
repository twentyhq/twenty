import { isDefined } from 'twenty-sdk/utils';

import { type InstagramImportChatMessagesJobPayload } from 'src/logic-functions/types/instagram-import-chat-messages-job-payload.type';
import { type InstagramCounterpart } from 'src/logic-functions/types/instagram-counterpart.type';
import { getNextInstagramChatMessagesPage } from 'src/logic-functions/utils/get-next-instagram-chat-messages-page.util';
import { mapInstagramMessages } from 'src/logic-functions/utils/map-instagram-messages.util';
import { listUnipileChatMessagesPage } from 'src/unipile/utils/list-unipile-chat-messages-page.util';

type InstagramChatMessagesPagePosition = Pick<
  InstagramImportChatMessagesJobPayload,
  'cursor' | 'offset' | 'oldestMessage' | 'repeatedPageCount'
>;

export const hasInstagramUserSentMessage = async ({
  accountId,
  chatId,
  channelHandle,
  counterparts,
  deadlineAtMs,
}: {
  accountId: string;
  chatId: string;
  channelHandle: string;
  counterparts: InstagramCounterpart[];
  deadlineAtMs: number;
}): Promise<boolean> => {
  let position: InstagramChatMessagesPagePosition | null = {};

  while (isDefined(position)) {
    if (Date.now() >= deadlineAtMs) {
      console.warn(
        `[instagram] chat ${chatId}: no message sent by the member found before the deadline`,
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
      mapInstagramMessages({
        messages: page.items,
        channelHandle,
        counterparts,
      }).some(({ message }) => message.is_sender)
    ) {
      return true;
    }

    position = getNextInstagramChatMessagesPage({ ...position, page });
  }

  return false;
};
