import { defineLogicFunction } from 'twenty-sdk/define';
import { listConnections } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { TELEGRAM_PROVIDER_NAME } from 'src/constants/telegram-provider-name.constant';
import { TELEGRAM_UNIPILE_ACCOUNT_REMOVAL_RETRY_DELAYS_MILLISECONDS } from 'src/constants/telegram-unipile-account-removal-retry-delays-milliseconds.constant';
import { TELEGRAM_REMOVE_UNIPILE_ACCOUNT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type TelegramRemoveUnipileAccountJobPayload } from 'src/logic-functions/types/telegram-remove-unipile-account-job-payload.type';
import { removeTelegramUnipileAccount } from 'src/logic-functions/utils/remove-telegram-unipile-account.util';
import { scheduleTelegramUnipileAccountRemoval } from 'src/logic-functions/utils/schedule-telegram-unipile-account-removal.util';

export const telegramRemoveUnipileAccountHandler = async ({
  unipileAccountId,
  attempt = 0,
}: TelegramRemoveUnipileAccountJobPayload): Promise<{
  removed: boolean;
  reason?: string;
}> => {
  const connections = await listConnections({
    providerName: TELEGRAM_PROVIDER_NAME,
  });

  // A connection can be added back with the account before the job runs
  if (
    connections.some(
      (connection) => connection.externalAccountId === unipileAccountId,
    )
  ) {
    return { removed: false, reason: 'Account is in use by a connection' };
  }

  try {
    await removeTelegramUnipileAccount(unipileAccountId);

    return { removed: true };
  } catch (error) {
    const retryDelayMs =
      TELEGRAM_UNIPILE_ACCOUNT_REMOVAL_RETRY_DELAYS_MILLISECONDS[attempt];

    if (!isDefined(retryDelayMs)) {
      throw error;
    }

    console.warn(
      `[telegram] Unipile account ${unipileAccountId} removal failed, retrying in ${retryDelayMs}ms: ${error instanceof Error ? error.message : String(error)}`,
    );

    await scheduleTelegramUnipileAccountRemoval({
      unipileAccountId,
      attempt: attempt + 1,
      delayMs: retryDelayMs,
    });

    return { removed: false, reason: 'Retry scheduled' };
  }
};

export default defineLogicFunction({
  universalIdentifier: TELEGRAM_REMOVE_UNIPILE_ACCOUNT_UNIVERSAL_IDENTIFIER,
  name: 'telegram-remove-unipile-account',
  description:
    'Deletes a Unipile account no Telegram connection uses anymore, retrying over a day when Unipile refuses, since Unipile bills every connected account.',
  timeoutSeconds: 15,
  handler: telegramRemoveUnipileAccountHandler,
});
