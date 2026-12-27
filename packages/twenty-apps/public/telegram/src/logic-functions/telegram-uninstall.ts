import { CoreApiClient } from 'twenty-client-sdk/core';
import { defineUninstallLogicFunction } from 'twenty-sdk/define';
import { listConnections } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { TELEGRAM_PROVIDER_NAME } from 'src/constants/telegram-sync';
import { TELEGRAM_UNINSTALL_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { findTelegramUserLinks } from 'src/logic-functions/data/find-telegram-user-links';
import { isLegacyTelegramLoginConnection } from 'src/logic-functions/utils/is-legacy-telegram-login-connection.util';
import { releaseTelegramUserClaim } from 'src/logic-functions/utils/release-telegram-user-claim';
import { removeTelegramConnectionResources } from 'src/logic-functions/utils/remove-telegram-connection-resources.util';

export const telegramUninstallHandler = async (): Promise<{
  removedConnectionCount: number;
  releasedClaimCount: number;
}> => {
  const links = await findTelegramUserLinks({
    client: new CoreApiClient({ runAs: 'application' }),
  });
  const claimedTelegramUserIds = links
    .map((link) => link.telegramUserId)
    .filter(isDefined);

  for (const telegramUserId of claimedTelegramUserIds) {
    await releaseTelegramUserClaim(telegramUserId);
  }

  const connections = await listConnections({
    providerName: TELEGRAM_PROVIDER_NAME,
  });
  const failedConnectionIds: string[] = [];

  for (const connection of connections) {
    try {
      await removeTelegramConnectionResources({
        connectedAccountId: connection.id,
        unipileAccountId: isLegacyTelegramLoginConnection(
          connection.externalAccountId,
        )
          ? null
          : connection.externalAccountId,
        shouldDeleteMessageChannels: true,
      });
    } catch (error) {
      console.error(
        `[telegram] cleanup failed for connection ${connection.id} (Unipile account ${connection.externalAccountId}): ${error instanceof Error ? error.message : String(error)}`,
      );
      failedConnectionIds.push(connection.id);
    }
  }

  if (failedConnectionIds.length > 0) {
    throw new Error(
      `Telegram cleanup failed for connections ${failedConnectionIds.join(', ')}`,
    );
  }

  return {
    removedConnectionCount: connections.length,
    releasedClaimCount: claimedTelegramUserIds.length,
  };
};

export default defineUninstallLogicFunction({
  universalIdentifier: TELEGRAM_UNINSTALL_UNIVERSAL_IDENTIFIER,
  name: 'telegram-uninstall',
  description:
    'Runs when the app is uninstalled, before its metadata is deleted. Releases the server-scoped claim of every Telegram account linked to the bot, so it can be connected from another workspace, and removes the message channel, Unipile account and webhook routing of every Telegram connection.',
  timeoutSeconds: 60,
  handler: telegramUninstallHandler,
});
