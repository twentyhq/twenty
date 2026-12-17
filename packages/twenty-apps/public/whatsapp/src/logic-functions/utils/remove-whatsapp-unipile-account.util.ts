import { kv } from 'twenty-sdk/logic-function';

import { deleteWhatsappUnipileAccountLinkedAt } from 'src/logic-functions/utils/whatsapp-unipile-account-linked-at-kv.util';
import { deleteUnipileAccountOrThrow } from 'src/unipile/utils/delete-unipile-account-or-throw.util';
import { getUnipileAccountClaimKey } from 'src/unipile/utils/get-unipile-account-claim-key.util';

export const removeWhatsappUnipileAccount = async (
  unipileAccountId: string,
): Promise<void> => {
  await deleteUnipileAccountOrThrow(unipileAccountId);
  await deleteWhatsappUnipileAccountLinkedAt(unipileAccountId);
  await kv.delete(getUnipileAccountClaimKey(unipileAccountId), {
    scope: 'SERVER',
  });
};
