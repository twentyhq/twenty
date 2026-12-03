import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { WHATSAPP_OWNER_NAME_REQUEST_TIMEOUT_MILLISECONDS } from 'src/constants/whatsapp-owner-name-request-timeout-milliseconds.constant';
import { getWhatsappPhoneHandle } from 'src/logic-functions/utils/get-whatsapp-phone-handle.util';
import { getWhatsappUserName } from 'src/logic-functions/utils/get-whatsapp-user-name.util';
import { type UnipileAccount } from 'src/unipile/types/unipile-account.type';
import { getUnipileUser } from 'src/unipile/utils/get-unipile-user.util';

// Unipile labels an account with no name by its phone number, which is the handle, not a name
const toName = (label: string | undefined): string | undefined => {
  const name = label?.trim();

  return isNonEmptyString(name) &&
    !isDefined(getWhatsappPhoneHandle({ id: name }))
    ? name
    : undefined;
};

export const getWhatsappAccountOwnerName = async (
  account: Pick<UnipileAccount, 'id' | 'name'>,
): Promise<string | undefined> => {
  const accountName = toName(account.name);

  if (isDefined(accountName)) {
    return accountName;
  }

  // The name is only a label: a failed, slow or rate limited profile read must not fail the linking
  const profile = await getUnipileUser({
    accountId: account.id,
    userId: 'me',
    deadlineAtMs: Date.now() + WHATSAPP_OWNER_NAME_REQUEST_TIMEOUT_MILLISECONDS,
  }).catch(() => undefined);

  return isDefined(profile) ? toName(getWhatsappUserName(profile)) : undefined;
};
