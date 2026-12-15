import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import { listConnections } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { TELEGRAM_PROVIDER_NAME } from 'src/constants/telegram-provider-name.constant';
import { TELEGRAM_UNIPILE_ACCOUNT_REMOVAL_RETRY_DELAYS_MILLISECONDS } from 'src/constants/telegram-unipile-account-removal-retry-delays-milliseconds.constant';
import { TELEGRAM_ON_DISCONNECT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type TelegramConnectionHookPayload } from 'src/logic-functions/types/telegram-connection-hook-payload.type';
import { isLegacyTelegramLoginConnection } from 'src/logic-functions/utils/is-legacy-telegram-login-connection.util';
import { removeTelegramConnectionResources } from 'src/logic-functions/utils/remove-telegram-connection-resources.util';
import { scheduleTelegramUnipileAccountRemoval } from 'src/logic-functions/utils/schedule-telegram-unipile-account-removal.util';
import { unlinkTelegramBotUser } from 'src/logic-functions/utils/unlink-telegram-bot-user.util';

export const telegramOnDisconnectHandler = async ({
  connectedAccountId,
}: TelegramConnectionHookPayload): Promise<{ success: true }> => {
  // getConnection throws for auth-failed connections, which are the ones members most often remove
  const connections = await listConnections({
    providerName: TELEGRAM_PROVIDER_NAME,
  });
  const connection = connections.find(({ id }) => id === connectedAccountId);

  if (isDefined(connection)) {
    await unlinkTelegramBotUser({
      connection,
      otherConnections: connections.filter(({ id }) => id !== connection.id),
    });
  }

  const externalAccountId = connection?.externalAccountId ?? null;
  const unipileAccountId = isLegacyTelegramLoginConnection(externalAccountId)
    ? null
    : externalAccountId;

  try {
    await removeTelegramConnectionResources({
      connectedAccountId,
      unipileAccountId,
    });
  } catch (error) {
    // Core deletes the connection even when this hook fails; the delay lets it go first
    if (isNonEmptyString(unipileAccountId)) {
      await scheduleTelegramUnipileAccountRemoval({
        unipileAccountId,
        delayMs: TELEGRAM_UNIPILE_ACCOUNT_REMOVAL_RETRY_DELAYS_MILLISECONDS[0],
      });
    }

    throw error;
  }

  return { success: true };
};

export default defineLogicFunction({
  universalIdentifier: TELEGRAM_ON_DISCONNECT_UNIVERSAL_IDENTIFIER,
  name: 'telegram-on-disconnect',
  description:
    'Removes the link between a Telegram account and its workspace member, and deletes the message channel and the Unipile account of a removed Telegram connection.',
  timeoutSeconds: 30,
  handler: telegramOnDisconnectHandler,
});
