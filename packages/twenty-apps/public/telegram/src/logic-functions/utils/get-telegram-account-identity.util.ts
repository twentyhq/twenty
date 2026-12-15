import { isDefined } from 'twenty-sdk/utils';

import { TELEGRAM_ACCOUNT_PROFILE_REQUEST_TIMEOUT_MILLISECONDS } from 'src/constants/telegram-account-profile-request-timeout-milliseconds.constant';
import { getTelegramHandle } from 'src/logic-functions/utils/get-telegram-handle.util';
import { getTelegramUserName } from 'src/logic-functions/utils/get-telegram-user-name.util';
import { toTelegramName } from 'src/logic-functions/utils/to-telegram-name.util';
import { type UnipileAccount } from 'src/unipile/types/unipile-account.type';
import { getUnipileUser } from 'src/unipile/utils/get-unipile-user.util';

export const getTelegramAccountIdentity = async ({
  account,
  deadlineAtMs,
}: {
  account: Pick<UnipileAccount, 'id' | 'name' | 'user_id'>;
  deadlineAtMs: number;
}): Promise<{ handle: string; name: string }> => {
  const profileDeadlineAtMs = Math.min(
    deadlineAtMs,
    Date.now() + TELEGRAM_ACCOUNT_PROFILE_REQUEST_TIMEOUT_MILLISECONDS,
  );

  // The profile only adds the username and name: a failed, slow or rate limited read must not fail the linking
  const profile =
    profileDeadlineAtMs > Date.now()
      ? await getUnipileUser({
          accountId: account.id,
          userId: 'me',
          deadlineAtMs: profileDeadlineAtMs,
        }).catch(() => undefined)
      : undefined;

  const handle =
    (isDefined(profile) ? getTelegramHandle(profile) : undefined) ??
    getTelegramHandle({ id: account.user_id }) ??
    account.user_id;

  return {
    handle,
    name:
      (isDefined(profile)
        ? toTelegramName(getTelegramUserName(profile))
        : undefined) ??
      toTelegramName(account.name) ??
      handle,
  };
};
