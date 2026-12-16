import { kv } from 'twenty-sdk/logic-function';

import { deleteMessengerUnipileAccountLinkedAt } from 'src/logic-functions/utils/messenger-unipile-account-linked-at-kv.util';
import { deleteUnipileAccountOrThrow } from 'src/unipile/utils/delete-unipile-account-or-throw.util';
import { getUnipileAccountClaimKey } from 'src/unipile/utils/get-unipile-account-claim-key.util';

export const removeMessengerUnipileAccount = async (
  unipileAccountId: string,
): Promise<void> => {
  await deleteUnipileAccountOrThrow(unipileAccountId);
  await deleteMessengerUnipileAccountLinkedAt(unipileAccountId);
  await kv.delete(getUnipileAccountClaimKey(unipileAccountId), {
    scope: 'SERVER',
  });
};
