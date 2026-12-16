import { UnipileUsers } from '@unipile/sdk';
import { isDefined } from 'twenty-sdk/utils';

import { type UnipileUser } from 'src/unipile/types/unipile-user.type';
import { requestUnipile } from 'src/unipile/utils/request-unipile.util';
import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';

export const getUnipileUser = async ({
  accountId,
  userId,
  deadlineAtMs,
}: {
  accountId: string;
  userId: string;
  deadlineAtMs?: number;
}): Promise<UnipileUser> => {
  const signal = isDefined(deadlineAtMs)
    ? AbortSignal.timeout(Math.max(deadlineAtMs - Date.now(), 1))
    : undefined;
  const { data } = await requestUnipile(
    'get user profile',
    () =>
      new UnipileUsers().getUserProfile({
        ...getUnipileRequestOptions(),
        signal,
        path: { account_id: accountId, user_id: userId },
      }),
    { deadlineAtMs },
  );

  return data;
};
