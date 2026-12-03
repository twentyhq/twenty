import { isDefined } from 'twenty-sdk/utils';

import { WHATSAPP_OWNER_NAME_REQUEST_TIMEOUT_MILLISECONDS } from 'src/constants/whatsapp-owner-name-request-timeout-milliseconds.constant';
import { getWhatsappUserName } from 'src/logic-functions/utils/get-whatsapp-user-name.util';
import { type UnipileAccount } from 'src/unipile/types/unipile-account.type';
import { getUnipileUser } from 'src/unipile/utils/get-unipile-user.util';

const hasLetter = (value: string | undefined): value is string =>
  isDefined(value) && /\p{L}/u.test(value);

export const getWhatsappAccountOwnerName = async (
  account: Pick<UnipileAccount, 'id' | 'name'>,
): Promise<string | undefined> => {
  if (hasLetter(account.name)) {
    return account.name;
  }

  // The name is only a label: a failed, slow or rate limited profile read must not fail the linking
  const profile = await getUnipileUser({
    accountId: account.id,
    userId: 'me',
    deadlineAtMs: Date.now() + WHATSAPP_OWNER_NAME_REQUEST_TIMEOUT_MILLISECONDS,
  }).catch(() => undefined);

  const profileName = isDefined(profile)
    ? getWhatsappUserName(profile)
    : undefined;

  return hasLetter(profileName) ? profileName : undefined;
};
