import { kv } from 'twenty-sdk/logic-function';

import { deleteInstagramUnipileAccountLinkedAt } from 'src/logic-functions/utils/instagram-unipile-account-linked-at-kv.util';
import { deleteUnipileAccountOrThrow } from 'src/unipile/utils/delete-unipile-account-or-throw.util';
import { getUnipileAccountClaimKey } from 'src/unipile/utils/get-unipile-account-claim-key.util';

export const removeInstagramUnipileAccount = async (
  unipileAccountId: string,
): Promise<void> => {
  await deleteUnipileAccountOrThrow(unipileAccountId);
  await deleteInstagramUnipileAccountLinkedAt(unipileAccountId);
  await kv.delete(getUnipileAccountClaimKey(unipileAccountId), {
    scope: 'SERVER',
  });
};
