import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import { listConnections } from 'twenty-sdk/logic-function';

import { LINKEDIN_PROVIDER_NAME } from 'src/constants/linkedin-provider-name.constant';
import { LINKEDIN_UNIPILE_ACCOUNT_REMOVAL_RETRY_DELAYS_MILLISECONDS } from 'src/constants/linkedin-unipile-account-removal-retry-delays-milliseconds.constant';
import { LINKEDIN_ON_DISCONNECT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type LinkedinConnectionHookPayload } from 'src/logic-functions/types/linkedin-connection-hook-payload.type';
import { deleteLinkedinUnipileAccountLinkedAt } from 'src/logic-functions/utils/linkedin-unipile-account-linked-at-kv.util';
import { scheduleLinkedinUnipileAccountRemoval } from 'src/logic-functions/utils/schedule-linkedin-unipile-account-removal.util';
import { removeLinkedinConnectionResources } from 'src/logic-functions/utils/remove-linkedin-connection-resources.util';

// getConnection throws for auth-failed connections, which are the ones members
// most often remove, so the Unipile account id is read from the list instead.
const findUnipileAccountId = async (
  connectedAccountId: string,
): Promise<string | null> => {
  const connections = await listConnections({
    providerName: LINKEDIN_PROVIDER_NAME,
  });

  return (
    connections.find((connection) => connection.id === connectedAccountId)
      ?.externalAccountId ?? null
  );
};

export const linkedinOnDisconnectHandler = async ({
  connectedAccountId,
}: LinkedinConnectionHookPayload): Promise<{ success: true }> => {
  const unipileAccountId = await findUnipileAccountId(connectedAccountId);

  try {
    // onConnect and the removal job read this record as a sign-in since the last disconnect
    if (isNonEmptyString(unipileAccountId)) {
      await deleteLinkedinUnipileAccountLinkedAt(unipileAccountId);
    }

    // Core deletes the channel and its messages itself when the member also deletes the synced data
    await removeLinkedinConnectionResources({
      connectedAccountId,
      unipileAccountId,
      shouldDeleteMessageChannels: false,
    });
  } catch (error) {
    // Core deletes the connection even when this hook fails; the delay lets it go first
    if (isNonEmptyString(unipileAccountId)) {
      await scheduleLinkedinUnipileAccountRemoval({
        unipileAccountId,
        connectedAccountId,
        disconnectedAt: new Date().toISOString(),
        delayMs: LINKEDIN_UNIPILE_ACCOUNT_REMOVAL_RETRY_DELAYS_MILLISECONDS[0],
      });
    }

    throw error;
  }

  return { success: true };
};

export default defineLogicFunction({
  universalIdentifier: LINKEDIN_ON_DISCONNECT_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-on-disconnect',
  description:
    'Deletes the Unipile account and the sync state of a removed LinkedIn connection, and keeps its message channel and messages unless the member deletes the synced data.',
  timeoutSeconds: 30,
  handler: linkedinOnDisconnectHandler,
});
