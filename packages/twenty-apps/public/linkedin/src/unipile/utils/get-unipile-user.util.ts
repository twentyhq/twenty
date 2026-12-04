import { UnipileUsers } from '@unipile/sdk';

import { type UnipileLinkedinProfile } from 'src/unipile/types/unipile-linkedin-profile.type';
import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import { requestUnipile } from 'src/unipile/utils/request-unipile.util';
import { toUnipileLinkedinProfile } from 'src/unipile/utils/to-unipile-linkedin-profile.util';

export const getUnipileUser = async ({
  accountId,
  userId,
  deadlineAtMs,
}: {
  accountId: string;
  userId: string;
  deadlineAtMs?: number;
}): Promise<UnipileLinkedinProfile> => {
  const { data } = await requestUnipile(
    'get user profile',
    () =>
      new UnipileUsers().getUserProfile({
        ...getUnipileRequestOptions(),
        path: { account_id: accountId, user_id: userId },
      }),
    { deadlineAtMs },
  );

  return toUnipileLinkedinProfile(data);
};
