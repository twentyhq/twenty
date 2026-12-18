import { isNonEmptyString } from '@sniptt/guards';
import { UnipileMessaging } from '@unipile/sdk';

import { UNIPILE_CHAT_MESSAGES_PAGE_SIZE } from 'src/unipile/constants/unipile-chat-messages-page-size.constant';
import { type UnipileMessage } from 'src/unipile/types/unipile-message.type';
import { type UnipilePage } from 'src/unipile/types/unipile-page.type';
import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import { requestUnipile } from 'src/unipile/utils/request-unipile.util';

export const listUnipileChatMessagesPage = async ({
  accountId,
  chatId,
  cursor,
  offset,
}: {
  accountId: string;
  chatId: string;
  cursor?: string;
  offset?: number;
}): Promise<UnipilePage<UnipileMessage>> => {
  const { data } = await requestUnipile('list chat messages', () =>
    new UnipileMessaging().getMessagesList({
      ...getUnipileRequestOptions(),
      path: { account_id: accountId, chat_id: chatId },
      query: {
        limit: UNIPILE_CHAT_MESSAGES_PAGE_SIZE,
        // Providers page by cursor or by offset, never both
        ...(isNonEmptyString(cursor) ? { cursor } : { offset }),
      },
    }),
  );

  return { items: data.data, nextCursor: data.next_cursor };
};
