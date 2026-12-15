import { isDefined } from 'twenty-sdk/utils';

import { getTelegramHandle } from 'src/logic-functions/utils/get-telegram-handle.util';
import { getTelegramUserName } from 'src/logic-functions/utils/get-telegram-user-name.util';
import { toTelegramName } from 'src/logic-functions/utils/to-telegram-name.util';
import { getUnipileAccount } from 'src/unipile/utils/get-unipile-account.util';
import { getUnipileUser } from 'src/unipile/utils/get-unipile-user.util';

type TelegramChannelIdentity = { handle: string; displayName?: string };

export const getTelegramChannelIdentityOrThrow = async (
  unipileAccountId: string,
): Promise<TelegramChannelIdentity> => {
  const account = await getUnipileAccount(unipileAccountId);
  const profile = await getUnipileUser({
    accountId: unipileAccountId,
    userId: 'me',
  }).catch(() => undefined);
  const handle =
    (isDefined(profile) ? getTelegramHandle(profile) : undefined) ??
    getTelegramHandle({ id: account.user_id });

  if (!isDefined(handle)) {
    throw new Error(
      `Unipile account ${unipileAccountId} exposes no Telegram username or user id`,
    );
  }

  return {
    handle,
    displayName: toTelegramName(
      isDefined(profile) ? getTelegramUserName(profile) : account.name,
    ),
  };
};
