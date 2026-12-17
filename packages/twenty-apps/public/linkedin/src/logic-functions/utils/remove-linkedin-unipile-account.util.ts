import { kv } from 'twenty-sdk/logic-function';

import { getLinkedinProfileLookupsKey } from 'src/logic-functions/utils/get-linkedin-profile-lookups-key.util';
import { deleteLinkedinUnipileAccountLinkedAt } from 'src/logic-functions/utils/linkedin-unipile-account-linked-at-kv.util';
import { deleteUnipileAccountOrThrow } from 'src/unipile/utils/delete-unipile-account-or-throw.util';
import { getUnipileAccountClaimKey } from 'src/unipile/utils/get-unipile-account-claim-key.util';

export const removeLinkedinUnipileAccount = async (
  unipileAccountId: string,
): Promise<void> => {
  await deleteUnipileAccountOrThrow(unipileAccountId);
  await kv.delete(getLinkedinProfileLookupsKey(unipileAccountId));
  await deleteLinkedinUnipileAccountLinkedAt(unipileAccountId);
  await kv.delete(getUnipileAccountClaimKey(unipileAccountId), {
    scope: 'SERVER',
  });
};
