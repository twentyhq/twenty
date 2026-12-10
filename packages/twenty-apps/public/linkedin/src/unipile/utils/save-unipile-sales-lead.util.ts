import { UnipileLinkedIn } from '@unipile/sdk';

import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import { requestUnipile } from 'src/unipile/utils/request-unipile.util';

export const saveUnipileSalesLead = async ({
  accountId,
  listId,
  userId,
}: {
  accountId: string;
  listId: string;
  userId: string;
}): Promise<void> => {
  await requestUnipile(
    'save sales navigator lead',
    () =>
      new UnipileLinkedIn().saveSalesLeadToList({
        ...getUnipileRequestOptions(),
        path: { account_id: accountId, list_id: listId },
        body: { user_id: userId },
      }),
    { deadlineAtMs: Date.now() },
  );
};
