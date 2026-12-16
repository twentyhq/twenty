import { CoreApiClient } from 'twenty-client-sdk/core';
import { kv } from 'twenty-sdk/logic-function';

import { claimTelegramUser } from 'src/logic-functions/utils/claim-telegram-user';
import { getTelegramConnectionKvKey } from 'src/logic-functions/utils/get-telegram-connection-kv-key.util';
import { isTelegramUserIdHandle } from 'src/logic-functions/utils/get-telegram-handle.util';
import { persistTelegramUserLink } from 'src/logic-functions/utils/persist-telegram-user-link';
import { getUnipileAccount } from 'src/unipile/utils/get-unipile-account.util';

export type TelegramBotLinkOutcome =
  | { outcome: 'LINKED'; telegramUserId: string }
  | { outcome: 'LINK_CONFLICT' | 'LINKED_TO_ANOTHER_MEMBER' | 'NO_USER_ID' };

export const linkTelegramBotUser = async ({
  connectedAccountId,
  unipileAccountId,
  workspaceId,
  workspaceMemberId,
  name,
  handle,
}: {
  connectedAccountId: string;
  unipileAccountId: string;
  workspaceId: string;
  workspaceMemberId: string;
  name: string;
  handle: string;
}): Promise<TelegramBotLinkOutcome> => {
  const { user_id: telegramUserId } = await getUnipileAccount(unipileAccountId);

  // The bot addresses members by the id the Bot API uses, which Unipile exposes as the account user id
  if (!isTelegramUserIdHandle(telegramUserId)) {
    console.warn(
      `[telegram] Unipile account ${unipileAccountId} has no numeric Telegram user id, the bot cannot recognize it`,
    );

    return { outcome: 'NO_USER_ID' };
  }

  const isClaimed = await claimTelegramUser({ telegramUserId, workspaceId });

  if (!isClaimed) {
    return { outcome: 'LINK_CONFLICT' };
  }

  await kv.set(
    getTelegramConnectionKvKey({ kind: 'bot-user', connectedAccountId }),
    telegramUserId,
  );

  const persistOutcome = await persistTelegramUserLink({
    client: new CoreApiClient({ runAs: 'application' }),
    user: {
      id: Number(telegramUserId),
      first_name: name,
      username: isTelegramUserIdHandle(handle) ? undefined : handle,
    },
    workspaceMemberId,
  });

  return persistOutcome === 'LINKED'
    ? { outcome: 'LINKED', telegramUserId }
    : { outcome: persistOutcome };
};
