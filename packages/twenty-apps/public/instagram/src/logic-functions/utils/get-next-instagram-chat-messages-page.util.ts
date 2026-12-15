import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { INSTAGRAM_HISTORY_IMPORT_REPEATED_PAGE_LIMIT } from 'src/constants/instagram-history-import-repeated-page-limit.constant';
import { type InstagramImportChatMessagesJobPayload } from 'src/logic-functions/types/instagram-import-chat-messages-job-payload.type';
import { UNIPILE_CHAT_MESSAGES_PAGE_SIZE } from 'src/unipile/constants/unipile-chat-messages-page-size.constant';
import { type UnipileMessage } from 'src/unipile/types/unipile-message.type';
import { type UnipilePage } from 'src/unipile/types/unipile-page.type';

type InstagramChatMessagesPagePosition = Pick<
  InstagramImportChatMessagesJobPayload,
  'cursor' | 'offset' | 'oldestMessage' | 'repeatedPageCount'
>;

// Unipile pages a provider by cursor or by offset: without a cursor, a full page is followed by its offset
export const getNextInstagramChatMessagesPage = ({
  page,
  cursor,
  offset = 0,
  oldestMessage: previousOldestMessage,
  repeatedPageCount = 0,
}: InstagramChatMessagesPagePosition & {
  page: UnipilePage<UnipileMessage>;
}): InstagramChatMessagesPagePosition | null => {
  const oldestMessage = page.items[page.items.length - 1];

  if (!isDefined(oldestMessage)) {
    return null;
  }

  if (isNonEmptyString(page.nextCursor)) {
    return page.nextCursor === cursor ? null : { cursor: page.nextCursor };
  }

  if (
    isNonEmptyString(cursor) ||
    page.items.length < UNIPILE_CHAT_MESSAGES_PAGE_SIZE
  ) {
    return null;
  }

  const nextOffset = offset + page.items.length;
  // A tied date is not counted as older: an ignored offset can reorder the messages sharing one
  const isReachingOlderMessages =
    !isDefined(previousOldestMessage) ||
    Date.parse(oldestMessage.timestamp) <
      Date.parse(previousOldestMessage.timestamp);

  if (isReachingOlderMessages) {
    return {
      offset: nextOffset,
      oldestMessage: { timestamp: oldestMessage.timestamp },
      repeatedPageCount: 0,
    };
  }

  // Either new messages shifted the listing, and a further offset gets past them, or the offset is ignored
  return repeatedPageCount < INSTAGRAM_HISTORY_IMPORT_REPEATED_PAGE_LIMIT
    ? {
        offset: nextOffset,
        oldestMessage: previousOldestMessage,
        repeatedPageCount: repeatedPageCount + 1,
      }
    : null;
};
