import { UnipileUsers } from '@unipile/sdk';

import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import { requestUnipile } from 'src/unipile/utils/request-unipile.util';

export const followUnipileUser = async ({
  accountId,
  userId,
}: {
  accountId: string;
  userId: string;
}): Promise<void> => {
  await requestUnipile(
    'follow user',
    () =>
      new UnipileUsers().followUser({
        ...getUnipileRequestOptions(),
        path: { account_id: accountId, user_id: userId },
      }),
    { deadlineAtMs: Date.now() },
  );
};
