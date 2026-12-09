import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { type WhatsappImportChatMessagesJobPayload } from 'src/logic-functions/types/whatsapp-import-chat-messages-job-payload.type';
import { UNIPILE_CHAT_MESSAGES_PAGE_SIZE } from 'src/unipile/constants/unipile-chat-messages-page-size.constant';
import { type UnipileMessage } from 'src/unipile/types/unipile-message.type';
import { type UnipilePage } from 'src/unipile/types/unipile-page.type';

type WhatsappChatMessagesPagePosition = Pick<
  WhatsappImportChatMessagesJobPayload,
  'cursor' | 'offset' | 'oldestMessageTimestamp'
>;

// Unipile pages a provider by cursor or by offset: without a cursor, a full page is followed by its offset
export const getNextWhatsappChatMessagesPage = ({
  page,
  cursor,
  offset = 0,
  oldestMessageTimestamp,
}: WhatsappChatMessagesPagePosition & {
  page: UnipilePage<UnipileMessage>;
}): WhatsappChatMessagesPagePosition | null => {
  const [newestMessage] = page.items;

  if (!isDefined(newestMessage)) {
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

  // A provider that ignores the offset serves its most recent page again
  if (
    isDefined(oldestMessageTimestamp) &&
    Date.parse(newestMessage.timestamp) > Date.parse(oldestMessageTimestamp)
  ) {
    return null;
  }

  return {
    offset: offset + page.items.length,
    oldestMessageTimestamp: page.items[page.items.length - 1].timestamp,
  };
};
