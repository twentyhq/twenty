import { isNonEmptyString } from '@sniptt/guards';
import { UnipileMessaging } from '@unipile/sdk';

import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import { requestUnipile } from 'src/unipile/utils/request-unipile.util';

export const startUnipileChat = async ({
  accountId,
  userIds,
  name,
  text,
  deadlineAtMs,
}: {
  accountId: string;
  // A single id starts a 1:1 chat, an array starts a group
  userIds: string | string[];
  name?: string;
  text: string;
  deadlineAtMs: number;
}): Promise<{ chatId: string; messageId: string | null }> => {
  const { data } = await requestUnipile(
    'start chat',
    () =>
      new UnipileMessaging().startChat({
        ...getUnipileRequestOptions(),
        path: { account_id: accountId },
        body: {
          text,
          users_ids: userIds,
          ...(isNonEmptyString(name) ? { name } : {}),
        },
      }),
    { deadlineAtMs },
  );

  const [messageId] = [data.message_id].flat();

  return {
    chatId: data.chat_id,
    messageId: isNonEmptyString(messageId) ? messageId : null,
  };
};
