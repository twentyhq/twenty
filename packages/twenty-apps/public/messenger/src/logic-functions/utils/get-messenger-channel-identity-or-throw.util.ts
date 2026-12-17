import { isDefined } from 'twenty-sdk/utils';

import { MESSENGER_OWNER_NAME_REQUEST_TIMEOUT_MILLISECONDS } from 'src/constants/messenger-unipile.constant';
import { getMessengerAccountHandle } from 'src/logic-functions/utils/get-messenger-account-handle.util';
import { getMessengerProfileHandle } from 'src/logic-functions/utils/get-messenger-profile-handle.util';
import { getMessengerUserName } from 'src/logic-functions/utils/get-messenger-user-name.util';
import { toMessengerName } from 'src/logic-functions/utils/to-messenger-name.util';
import { getUnipileAccount } from 'src/unipile/utils/get-unipile-account.util';
import { getUnipileUser } from 'src/unipile/utils/get-unipile-user.util';

type MessengerChannelIdentity = { handle: string; displayName?: string };

export const getMessengerChannelIdentityOrThrow = async (
  unipileAccountId: string,
): Promise<MessengerChannelIdentity> => {
  const account = await getUnipileAccount(unipileAccountId);
  // Optional: a rate limited read must leave time for the account name fallback
  const profile = await getUnipileUser({
    accountId: unipileAccountId,
    userId: 'me',
    deadlineAtMs:
      Date.now() + MESSENGER_OWNER_NAME_REQUEST_TIMEOUT_MILLISECONDS,
  }).catch(() => undefined);
  const handle =
    (isDefined(profile) ? getMessengerProfileHandle(profile) : undefined) ??
    getMessengerAccountHandle(account);

  if (!isDefined(handle)) {
    throw new Error(
      `Unipile account ${unipileAccountId} exposes no Messenger username`,
    );
  }

  return {
    handle,
    displayName: isDefined(profile)
      ? toMessengerName(getMessengerUserName(profile))
      : undefined,
  };
};
