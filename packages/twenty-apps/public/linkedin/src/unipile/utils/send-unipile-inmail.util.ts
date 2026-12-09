import { UnipileMessaging } from '@unipile/sdk';

import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import { requestUnipile } from 'src/unipile/utils/request-unipile.util';

export const sendUnipileInmail = async ({
  accountId,
  userId,
  text,
}: {
  accountId: string;
  userId: string;
  text: string;
}): Promise<string> => {
  const { data } = await requestUnipile(
    'send inmail',
    () =>
      new UnipileMessaging().startChat({
        ...getUnipileRequestOptions(),
        path: { account_id: accountId },
        body: {
          text,
          users_ids: [userId],
          specifics: { linkedin: { classic: { inmail: true } } },
        },
      }),
    { deadlineAtMs: Date.now() },
  );

  return data.chat_id;
};
