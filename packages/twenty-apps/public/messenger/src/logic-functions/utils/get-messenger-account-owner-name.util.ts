import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { MESSENGER_OWNER_NAME_REQUEST_TIMEOUT_MILLISECONDS } from 'src/constants/messenger-unipile.constant';
import { getMessengerUserName } from 'src/logic-functions/utils/get-messenger-user-name.util';
import { toMessengerName } from 'src/logic-functions/utils/to-messenger-name.util';
import { type UnipileAccount } from 'src/unipile/types/unipile-account.type';
import { getUnipileUser } from 'src/unipile/utils/get-unipile-user.util';
import { formatMessengerHandle } from 'src/utils/format-messenger-handle.util';

const getAccountLabel = (
  account: Pick<UnipileAccount, 'name'>,
): string | undefined =>
  isNonEmptyString(account.name)
    ? formatMessengerHandle(account.name)
    : undefined;

export const getMessengerAccountOwnerName = async ({
  account,
  deadlineAtMs,
}: {
  account: Pick<UnipileAccount, 'id' | 'name'>;
  deadlineAtMs: number;
}): Promise<string | undefined> => {
  const profileDeadlineAtMs = Math.min(
    deadlineAtMs,
    Date.now() + MESSENGER_OWNER_NAME_REQUEST_TIMEOUT_MILLISECONDS,
  );

  if (profileDeadlineAtMs <= Date.now()) {
    return getAccountLabel(account);
  }

  // The name is only a label: a failed, slow or rate limited profile read must not fail the linking
  const profile = await getUnipileUser({
    accountId: account.id,
    userId: 'me',
    deadlineAtMs: profileDeadlineAtMs,
  }).catch(() => undefined);

  return (
    (isDefined(profile)
      ? toMessengerName(getMessengerUserName(profile))
      : undefined) ?? getAccountLabel(account)
  );
};
