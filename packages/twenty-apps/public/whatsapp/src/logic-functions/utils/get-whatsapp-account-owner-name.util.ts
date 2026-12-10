import { isDefined } from 'twenty-sdk/utils';

import { WHATSAPP_OWNER_NAME_REQUEST_TIMEOUT_MILLISECONDS } from 'src/constants/whatsapp-owner-name-request-timeout-milliseconds.constant';
import { getWhatsappUserName } from 'src/logic-functions/utils/get-whatsapp-user-name.util';
import { toWhatsappName } from 'src/logic-functions/utils/to-whatsapp-name.util';
import { type UnipileAccount } from 'src/unipile/types/unipile-account.type';
import { getUnipileUser } from 'src/unipile/utils/get-unipile-user.util';

export const getWhatsappAccountOwnerName = async ({
  account,
  deadlineAtMs,
}: {
  account: Pick<UnipileAccount, 'id' | 'name'>;
  deadlineAtMs: number;
}): Promise<string | undefined> => {
  const accountName = toWhatsappName(account.name);

  if (isDefined(accountName)) {
    return accountName;
  }

  const profileDeadlineAtMs = Math.min(
    deadlineAtMs,
    Date.now() + WHATSAPP_OWNER_NAME_REQUEST_TIMEOUT_MILLISECONDS,
  );

  if (profileDeadlineAtMs <= Date.now()) {
    return undefined;
  }

  // The name is only a label: a failed, slow or rate limited profile read must not fail the linking
  const profile = await getUnipileUser({
    accountId: account.id,
    userId: 'me',
    deadlineAtMs: profileDeadlineAtMs,
  }).catch(() => undefined);

  return isDefined(profile)
    ? toWhatsappName(getWhatsappUserName(profile))
    : undefined;
};
