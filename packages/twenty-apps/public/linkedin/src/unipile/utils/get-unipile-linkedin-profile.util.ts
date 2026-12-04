import { UnipileUsers } from '@unipile/sdk';

import { type UnipileLinkedinProfile } from 'src/unipile/types/unipile-linkedin-profile.type';
import { toUnipileLinkedinProfile } from 'src/unipile/utils/to-unipile-linkedin-profile.util';
import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import { requestUnipile } from 'src/unipile/utils/request-unipile.util';

export const getUnipileLinkedinProfile = async ({
  accountId,
  userId,
}: {
  accountId: string;
  userId: string;
}): Promise<UnipileLinkedinProfile> => {
  const { data } = await requestUnipile(
    'get user profile',
    () =>
      new UnipileUsers().getUserProfile({
        ...getUnipileRequestOptions(),
        path: { account_id: accountId, user_id: userId },
      }),
    { deadlineAtMs: Date.now() },
  );

  return toUnipileLinkedinProfile(data);
};
