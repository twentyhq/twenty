import { UnipileLinkedIn } from '@unipile/sdk';

import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import { requestUnipile } from 'src/unipile/utils/request-unipile.util';

export const saveUnipileSalesAccount = async ({
  accountId,
  listId,
  companyId,
}: {
  accountId: string;
  listId: string;
  companyId: string;
}): Promise<void> => {
  await requestUnipile(
    'save sales navigator account',
    () =>
      new UnipileLinkedIn().saveSalesAccountToList({
        ...getUnipileRequestOptions(),
        path: { account_id: accountId, list_id: listId },
        body: { company_id: companyId },
      }),
    { deadlineAtMs: Date.now() },
  );
};
