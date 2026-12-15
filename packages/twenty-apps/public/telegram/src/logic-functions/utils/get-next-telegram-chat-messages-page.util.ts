import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { TELEGRAM_HISTORY_IMPORT_REPEATED_PAGE_LIMIT } from 'src/constants/telegram-history-import';
import { type TelegramImportChatMessagesJobPayload } from 'src/logic-functions/types/telegram-import-chat-messages-job-payload.type';
import { UNIPILE_CHAT_MESSAGES_PAGE_SIZE } from 'src/constants/unipile';
import { type UnipileMessage } from 'src/unipile/types/unipile-message.type';
import { type UnipilePage } from 'src/unipile/types/unipile-page.type';
import { parseUnipileTimestamp } from 'src/unipile/utils/parse-unipile-timestamp.util';

type TelegramChatMessagesPagePosition = Pick<
  TelegramImportChatMessagesJobPayload,
  'cursor' | 'offset' | 'oldestMessage' | 'repeatedPageCount'
>;

// Unipile pages a provider by cursor or by offset: without a cursor, a full page is followed by its offset
export const getNextTelegramChatMessagesPage = ({
  page,
  cursor,
  offset = 0,
  oldestMessage: previousOldestMessage,
  repeatedPageCount = 0,
}: TelegramChatMessagesPagePosition & {
  page: UnipilePage<UnipileMessage>;
}): TelegramChatMessagesPagePosition | null => {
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
    (parseUnipileTimestamp(oldestMessage.timestamp) ?? 0) <
      (parseUnipileTimestamp(previousOldestMessage.timestamp) ?? 0);

  if (isReachingOlderMessages) {
    return {
      offset: nextOffset,
      oldestMessage: { timestamp: oldestMessage.timestamp },
      repeatedPageCount: 0,
    };
  }

  // Either new messages shifted the listing, and a further offset gets past them, or the offset is ignored
  return repeatedPageCount < TELEGRAM_HISTORY_IMPORT_REPEATED_PAGE_LIMIT
    ? {
        offset: nextOffset,
        oldestMessage: previousOldestMessage,
        repeatedPageCount: repeatedPageCount + 1,
      }
    : null;
};
