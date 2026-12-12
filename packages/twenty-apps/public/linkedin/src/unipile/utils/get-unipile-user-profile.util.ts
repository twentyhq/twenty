import { type GetUserProfileData, UnipileUsers } from '@unipile/sdk';

import { isDefined } from 'twenty-sdk/utils';

import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import { requestUnipile } from 'src/unipile/utils/request-unipile.util';

export const getUnipileUserProfile = async ({
  accountId,
  userId,
  sections,
  deadlineAtMs,
}: {
  accountId: string;
  userId: string;
  sections?: NonNullable<GetUserProfileData['query']>['with_sections'];
  deadlineAtMs?: number;
}) => {
  const { data } = await requestUnipile(
    'get user profile',
    () =>
      new UnipileUsers().getUserProfile({
        ...getUnipileRequestOptions(),
        path: { account_id: accountId, user_id: userId },
        ...(isDefined(sections) && { query: { with_sections: sections } }),
      }),
    { deadlineAtMs },
  );

  return data;
};
