import { isDefined } from 'twenty-sdk/utils';

import { INSTAGRAM_OWNER_NAME_REQUEST_TIMEOUT_MILLISECONDS } from 'src/constants/instagram-owner-name-request-timeout-milliseconds.constant';
import { getInstagramAccountHandle } from 'src/logic-functions/utils/get-instagram-account-handle.util';
import { getInstagramProfileHandle } from 'src/logic-functions/utils/get-instagram-profile-handle.util';
import { getInstagramUserName } from 'src/logic-functions/utils/get-instagram-user-name.util';
import { toInstagramName } from 'src/logic-functions/utils/to-instagram-name.util';
import { getUnipileAccount } from 'src/unipile/utils/get-unipile-account.util';
import { getUnipileUser } from 'src/unipile/utils/get-unipile-user.util';

type InstagramChannelIdentity = { handle: string; displayName?: string };

export const getInstagramChannelIdentityOrThrow = async (
  unipileAccountId: string,
): Promise<InstagramChannelIdentity> => {
  const account = await getUnipileAccount(unipileAccountId);
  // Optional: a rate limited read must leave time for the account name fallback
  const profile = await getUnipileUser({
    accountId: unipileAccountId,
    userId: 'me',
    deadlineAtMs:
      Date.now() + INSTAGRAM_OWNER_NAME_REQUEST_TIMEOUT_MILLISECONDS,
  }).catch(() => undefined);
  const handle =
    (isDefined(profile) ? getInstagramProfileHandle(profile) : undefined) ??
    getInstagramAccountHandle(account);

  if (!isDefined(handle)) {
    throw new Error(
      `Unipile account ${unipileAccountId} exposes no Instagram username`,
    );
  }

  return {
    handle,
    displayName: isDefined(profile)
      ? toInstagramName(getInstagramUserName(profile))
      : undefined,
  };
};
