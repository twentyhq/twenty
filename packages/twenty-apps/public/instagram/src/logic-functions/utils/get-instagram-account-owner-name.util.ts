import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { INSTAGRAM_OWNER_NAME_REQUEST_TIMEOUT_MILLISECONDS } from 'src/constants/instagram-owner-name-request-timeout-milliseconds.constant';
import { getInstagramUserName } from 'src/logic-functions/utils/get-instagram-user-name.util';
import { toInstagramName } from 'src/logic-functions/utils/to-instagram-name.util';
import { type UnipileAccount } from 'src/unipile/types/unipile-account.type';
import { getUnipileUser } from 'src/unipile/utils/get-unipile-user.util';
import { formatInstagramHandle } from 'src/utils/format-instagram-handle.util';

const getAccountLabel = (
  account: Pick<UnipileAccount, 'name'>,
): string | undefined =>
  isNonEmptyString(account.name)
    ? formatInstagramHandle(account.name)
    : undefined;

export const getInstagramAccountOwnerName = async ({
  account,
  deadlineAtMs,
}: {
  account: Pick<UnipileAccount, 'id' | 'name'>;
  deadlineAtMs: number;
}): Promise<string | undefined> => {
  const profileDeadlineAtMs = Math.min(
    deadlineAtMs,
    Date.now() + INSTAGRAM_OWNER_NAME_REQUEST_TIMEOUT_MILLISECONDS,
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
      ? toInstagramName(getInstagramUserName(profile))
      : undefined) ?? getAccountLabel(account)
  );
};
