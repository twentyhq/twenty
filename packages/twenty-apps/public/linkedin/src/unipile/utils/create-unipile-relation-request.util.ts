import { UnipileUsers } from '@unipile/sdk';

import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import { requestUnipile } from 'src/unipile/utils/request-unipile.util';

export const createUnipileRelationRequest = async ({
  accountId,
  userId,
  message,
}: {
  accountId: string;
  userId: string;
  message?: string;
}): Promise<string> => {
  const { data } = await requestUnipile(
    'send relation request',
    () =>
      new UnipileUsers().createRelationRequest({
        ...getUnipileRequestOptions(),
        path: { account_id: accountId },
        body: { user_id: userId, message },
      }),
    { deadlineAtMs: Date.now() },
  );

  return data.id;
};
