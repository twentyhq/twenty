import { UnipileMessaging } from '@unipile/sdk';

import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import { requestUnipile } from 'src/unipile/utils/request-unipile.util';

export const listUnipileUserChatIds = async ({
  accountId,
  userId,
  deadlineAtMs,
}: {
  accountId: string;
  userId: string;
  deadlineAtMs?: number;
}): Promise<string[]> => {
  const { data } = await requestUnipile(
    'get user chat',
    () =>
      new UnipileMessaging().getUserChat({
        ...getUnipileRequestOptions(),
        path: { account_id: accountId, user_id: userId },
      }),
    { deadlineAtMs },
  );

  return data.data.map(({ chat_id }) => chat_id);
};
