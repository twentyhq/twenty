import { defineUninstallLogicFunction } from 'twenty-sdk/define';
import { listConnections } from 'twenty-sdk/logic-function';

import { MESSENGER_PROVIDER_NAME } from 'src/constants/messenger-unipile.constant';
import { MESSENGER_UNINSTALL_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { removeMessengerConnectionResources } from 'src/logic-functions/utils/remove-messenger-connection-resources.util';

export const messengerUninstallHandler = async (): Promise<{
  removedConnectionCount: number;
}> => {
  const connections = await listConnections({
    providerName: MESSENGER_PROVIDER_NAME,
  });
  const failedConnectionIds: string[] = [];

  for (const connection of connections) {
    try {
      await removeMessengerConnectionResources({
        connectedAccountId: connection.id,
        unipileAccountId: connection.externalAccountId,
        shouldDeleteMessageChannels: true,
      });
    } catch (error) {
      console.error(
        `[messenger] cleanup failed for connection ${connection.id} (Unipile account ${connection.externalAccountId}): ${error instanceof Error ? error.message : String(error)}`,
      );
      failedConnectionIds.push(connection.id);
    }
  }

  if (failedConnectionIds.length > 0) {
    throw new Error(
      `Messenger cleanup failed for connections ${failedConnectionIds.join(', ')}`,
    );
  }

  return { removedConnectionCount: connections.length };
};

export default defineUninstallLogicFunction({
  universalIdentifier: MESSENGER_UNINSTALL_UNIVERSAL_IDENTIFIER,
  name: 'messenger-uninstall',
  description:
    'Removes the message channel, Unipile account and webhook routing of every Messenger connection when the app is uninstalled.',
  timeoutSeconds: 60,
  handler: messengerUninstallHandler,
});
