import { UnipileUsers } from '@unipile/sdk';
import { isDefined } from 'twenty-sdk/utils';

import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import { requestUnipile } from 'src/unipile/utils/request-unipile.util';

export const getUnipileUserVisit = async ({
  accountId,
  userId,
  deadlineAtMs,
}: {
  accountId: string;
  userId: string;
  deadlineAtMs?: number;
}): Promise<{ providerId: string; notifyVisitToken: string | undefined }> => {
  const { data } = await requestUnipile(
    'get user profile',
    () =>
      new UnipileUsers().getUserProfile({
        ...getUnipileRequestOptions(),
        path: { account_id: accountId, user_id: userId },
      }),
    { deadlineAtMs },
  );
  const { specifics } = data;

  return {
    providerId: data.id,
    notifyVisitToken:
      isDefined(specifics) && 'notify_visit_token' in specifics
        ? specifics.notify_visit_token
        : undefined,
  };
};
