import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  listConnections,
  listMessageChannels,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { TELEGRAM_PROVIDER_NAME } from 'src/constants/telegram-sync';
import { TELEGRAM_UNIPILE_ACCOUNT_REMOVAL_RETRY_DELAYS_MILLISECONDS } from 'src/constants/unipile';
import { TELEGRAM_REMOVE_UNIPILE_ACCOUNT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type TelegramRemoveUnipileAccountJobPayload } from 'src/logic-functions/types/telegram-remove-unipile-account-job-payload.type';
import { getTelegramUnipileAccountLinkedAt } from 'src/logic-functions/utils/telegram-unipile-account-linked-at-kv.util';
import { removeTelegramUnipileAccount } from 'src/logic-functions/utils/remove-telegram-unipile-account.util';
import { scheduleTelegramUnipileAccountRemoval } from 'src/logic-functions/utils/schedule-telegram-unipile-account-removal.util';

const RECONNECT_GRACE_MILLISECONDS = 15 * 60 * 1000;

// Core can still discard a sign-in after its callback recorded the link, so the link
// only holds the account while the onConnect of a reconnect may not have resumed the sync
const getReconnectGraceLeftMilliseconds = async ({
  unipileAccountId,
  disconnectedAt,
}: Pick<
  TelegramRemoveUnipileAccountJobPayload,
  'unipileAccountId' | 'disconnectedAt'
>): Promise<number> => {
  const linkedAt = await getTelegramUnipileAccountLinkedAt(unipileAccountId);

  if (
    !isNonEmptyString(disconnectedAt) ||
    !isNonEmptyString(linkedAt) ||
    Date.parse(linkedAt) <= Date.parse(disconnectedAt)
  ) {
    return 0;
  }

  return Math.max(
    Date.parse(linkedAt) + RECONNECT_GRACE_MILLISECONDS - Date.now(),
    0,
  );
};

// A disconnected connection stays listed with the sync of its channels disabled, and a reconnect reuses its id
const isUnipileAccountInUse = async ({
  unipileAccountId,
  connectedAccountId,
}: Pick<
  TelegramRemoveUnipileAccountJobPayload,
  'unipileAccountId' | 'connectedAccountId'
>): Promise<boolean> => {
  const connectionIds = (
    await listConnections({ providerName: TELEGRAM_PROVIDER_NAME })
  )
    .filter(
      (connection) =>
        connection.externalAccountId === unipileAccountId &&
        !isDefined(connection.authFailedAt),
    )
    .map(({ id }) => id);

  if (!isNonEmptyArray(connectionIds)) {
    return false;
  }

  const channels = await listMessageChannels();

  return connectionIds.some((connectionId) => {
    const connectionChannels = channels.filter(
      (channel) => channel.connectedAccountId === connectionId,
    );

    // Another connection added with the account has no channel until its onConnect runs
    return (
      connectionChannels.some(({ isSyncEnabled }) => isSyncEnabled) ||
      (connectionId !== connectedAccountId &&
        !isNonEmptyArray(connectionChannels))
    );
  });
};

export const telegramRemoveUnipileAccountHandler = async ({
  unipileAccountId,
  connectedAccountId,
  disconnectedAt,
  attempt = 0,
}: TelegramRemoveUnipileAccountJobPayload): Promise<{
  removed: boolean;
  reason?: string;
}> => {
  if (await isUnipileAccountInUse({ unipileAccountId, connectedAccountId })) {
    return { removed: false, reason: 'Account is in use by a connection' };
  }

  const reconnectGraceLeftMilliseconds =
    await getReconnectGraceLeftMilliseconds({
      unipileAccountId,
      disconnectedAt,
    });

  if (reconnectGraceLeftMilliseconds > 0) {
    await scheduleTelegramUnipileAccountRemoval({
      unipileAccountId,
      connectedAccountId,
      disconnectedAt,
      attempt: attempt + 1,
      delayMs: reconnectGraceLeftMilliseconds,
    });

    return { removed: false, reason: 'Waiting for the reconnect to finish' };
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
      connectedAccountId,
      disconnectedAt,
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
