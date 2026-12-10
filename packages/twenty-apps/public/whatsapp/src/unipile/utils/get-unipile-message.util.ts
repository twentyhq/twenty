import { UnipileMessaging } from '@unipile/sdk';

import { type UnipileMessage } from 'src/unipile/types/unipile-message.type';
import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import { requestUnipile } from 'src/unipile/utils/request-unipile.util';

export const getUnipileMessage = async ({
  accountId,
  chatId,
  messageId,
  deadlineAtMs,
}: {
  accountId: string;
  chatId: string;
  messageId: string;
  deadlineAtMs?: number;
}): Promise<UnipileMessage> => {
  const { data } = await requestUnipile(
    'get message',
    () =>
      new UnipileMessaging().getMessage({
        ...getUnipileRequestOptions(),
        path: { account_id: accountId, chat_id: chatId, message_id: messageId },
      }),
    { deadlineAtMs },
  );

  return data;
};
