import { UnipileUsers } from '@unipile/sdk';

import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import { requestUnipile } from 'src/unipile/utils/request-unipile.util';

export const deleteUnipileRelation = async ({
  accountId,
  userId,
}: {
  accountId: string;
  userId: string;
}): Promise<void> => {
  await requestUnipile(
    'delete relation',
    () =>
      new UnipileUsers().deleteRelation({
        ...getUnipileRequestOptions(),
        path: { account_id: accountId, user_id: userId },
      }),
    { deadlineAtMs: Date.now() },
  );
};
