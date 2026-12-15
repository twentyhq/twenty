import { UnipileUsers } from '@unipile/sdk';

import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import { requestUnipile } from 'src/unipile/utils/request-unipile.util';

export const visitUnipileUserProfile = async ({
  accountId,
  notifyVisitToken,
}: {
  accountId: string;
  notifyVisitToken: string;
}): Promise<void> => {
  await requestUnipile(
    'visit user profile',
    () =>
      new UnipileUsers().visitUserProfile({
        ...getUnipileRequestOptions(),
        path: { account_id: accountId },
        query: { token: notifyVisitToken },
      }),
    { deadlineAtMs: Date.now() },
  );
};
