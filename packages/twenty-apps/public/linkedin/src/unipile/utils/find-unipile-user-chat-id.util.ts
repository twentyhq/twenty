import { UnipileMessaging } from '@unipile/sdk';

import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import { requestUnipile } from 'src/unipile/utils/request-unipile.util';

export const findUnipileUserChatId = async ({
  accountId,
  userId,
}: {
  accountId: string;
  userId: string;
}): Promise<string | null> => {
  const { data } = await requestUnipile('get user chat', () =>
    new UnipileMessaging().getUserChat({
      ...getUnipileRequestOptions(),
      path: { account_id: accountId, user_id: userId },
    }),
  );

  return data.data[0]?.chat_id ?? null;
};
