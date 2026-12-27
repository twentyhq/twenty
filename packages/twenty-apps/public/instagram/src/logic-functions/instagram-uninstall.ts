import { defineUninstallLogicFunction } from 'twenty-sdk/define';
import { listConnections } from 'twenty-sdk/logic-function';

import { INSTAGRAM_PROVIDER_NAME } from 'src/constants/instagram-unipile.constant';
import { INSTAGRAM_UNINSTALL_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { removeInstagramConnectionResources } from 'src/logic-functions/utils/remove-instagram-connection-resources.util';

export const instagramUninstallHandler = async (): Promise<{
  removedConnectionCount: number;
}> => {
  const connections = await listConnections({
    providerName: INSTAGRAM_PROVIDER_NAME,
  });
  const failedConnectionIds: string[] = [];

  for (const connection of connections) {
    try {
      await removeInstagramConnectionResources({
        connectedAccountId: connection.id,
        unipileAccountId: connection.externalAccountId,
        shouldDeleteMessageChannels: true,
      });
    } catch (error) {
      console.error(
        `[instagram] cleanup failed for connection ${connection.id} (Unipile account ${connection.externalAccountId}): ${error instanceof Error ? error.message : String(error)}`,
      );
      failedConnectionIds.push(connection.id);
    }
  }

  if (failedConnectionIds.length > 0) {
    throw new Error(
      `Instagram cleanup failed for connections ${failedConnectionIds.join(', ')}`,
    );
  }

  return { removedConnectionCount: connections.length };
};

export default defineUninstallLogicFunction({
  universalIdentifier: INSTAGRAM_UNINSTALL_UNIVERSAL_IDENTIFIER,
  name: 'instagram-uninstall',
  description:
    'Removes the message channel, Unipile account and webhook routing of every Instagram connection when the app is uninstalled.',
  timeoutSeconds: 60,
  handler: instagramUninstallHandler,
});
