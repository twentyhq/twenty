import { definePostInstallLogicFunction } from 'twenty-sdk/define';
import {
  listConnections,
  reportConnectionAuthFailure,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { TELEGRAM_PROVIDER_NAME } from 'src/constants/telegram-provider-name.constant';
import { TELEGRAM_POST_INSTALL_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { TELEGRAM_CONNECTION_LEGACY_LOGIN_REASON } from 'src/logic-functions/constants/telegram-connection-legacy-login-reason';
import { ensureTelegramWebhook } from 'src/logic-functions/utils/ensure-telegram-webhook';
import { getTelegramBotCredentials } from 'src/logic-functions/utils/get-telegram-bot-credentials';
import { isLegacyTelegramLoginConnection } from 'src/logic-functions/utils/is-legacy-telegram-login-connection.util';

export const telegramPostInstallHandler = async (): Promise<{
  flaggedLegacyConnectionCount: number;
}> => {
  const connections = await listConnections({
    providerName: TELEGRAM_PROVIDER_NAME,
  });
  let flaggedLegacyConnectionCount = 0;

  for (const connection of connections) {
    if (
      isLegacyTelegramLoginConnection(connection.externalAccountId) &&
      !isDefined(connection.authFailedAt)
    ) {
      await reportConnectionAuthFailure({
        connectionId: connection.id,
        reason: TELEGRAM_CONNECTION_LEGACY_LOGIN_REASON,
      });
      flaggedLegacyConnectionCount += 1;
    }
  }

  const botCredentials = getTelegramBotCredentials();

  if (botCredentials.success) {
    await ensureTelegramWebhook(botCredentials.credentials);
  }

  return { flaggedLegacyConnectionCount };
};

export default definePostInstallLogicFunction({
  universalIdentifier: TELEGRAM_POST_INSTALL_UNIVERSAL_IDENTIFIER,
  name: 'telegram-post-install',
  description:
    'Runs when the app is installed or upgraded. Asks members connected with "Log in with Telegram" to reconnect through Unipile, and registers the bot webhook again when the bot is configured so Telegram sends the update types this version handles. Fails when Telegram refuses, so the job is retried.',
  timeoutSeconds: 60,
  shouldRunOnVersionUpgrade: true,
  shouldRunSynchronously: false,
  handler: telegramPostInstallHandler,
});
