import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import { listConnections } from 'twenty-sdk/logic-function';

import { INSTAGRAM_PROVIDER_NAME } from 'src/constants/instagram-provider-name.constant';
import { INSTAGRAM_UNIPILE_ACCOUNT_REMOVAL_RETRY_DELAYS_MILLISECONDS } from 'src/constants/instagram-unipile-account-removal-retry-delays-milliseconds.constant';
import { INSTAGRAM_ON_DISCONNECT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type InstagramConnectionHookPayload } from 'src/logic-functions/types/instagram-connection-hook-payload.type';
import { scheduleInstagramUnipileAccountRemoval } from 'src/logic-functions/utils/schedule-instagram-unipile-account-removal.util';
import { removeInstagramConnectionResources } from 'src/logic-functions/utils/remove-instagram-connection-resources.util';

// getConnection throws for auth-failed connections, which are the ones members
// most often remove, so the Unipile account id is read from the list instead.
const findUnipileAccountId = async (
  connectedAccountId: string,
): Promise<string | null> => {
  const connections = await listConnections({
    providerName: INSTAGRAM_PROVIDER_NAME,
  });

  return (
    connections.find((connection) => connection.id === connectedAccountId)
      ?.externalAccountId ?? null
  );
};

export const instagramOnDisconnectHandler = async ({
  connectedAccountId,
}: InstagramConnectionHookPayload): Promise<{ success: true }> => {
  const unipileAccountId = await findUnipileAccountId(connectedAccountId);

  try {
    await removeInstagramConnectionResources({
      connectedAccountId,
      unipileAccountId,
    });
  } catch (error) {
    // Core deletes the connection even when this hook fails; the delay lets it go first
    if (isNonEmptyString(unipileAccountId)) {
      await scheduleInstagramUnipileAccountRemoval({
        unipileAccountId,
        delayMs: INSTAGRAM_UNIPILE_ACCOUNT_REMOVAL_RETRY_DELAYS_MILLISECONDS[0],
      });
    }

    throw error;
  }

  return { success: true };
};

export default defineLogicFunction({
  universalIdentifier: INSTAGRAM_ON_DISCONNECT_UNIVERSAL_IDENTIFIER,
  name: 'instagram-on-disconnect',
  description:
    'Deletes the message channel and the Unipile account of a removed Instagram connection.',
  timeoutSeconds: 30,
  handler: instagramOnDisconnectHandler,
});
