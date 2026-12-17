import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import { listConnections } from 'twenty-sdk/logic-function';

import {
  MESSENGER_PROVIDER_NAME,
  MESSENGER_UNIPILE_ACCOUNT_REMOVAL_RETRY_DELAYS_MILLISECONDS,
} from 'src/constants/messenger-unipile.constant';
import { MESSENGER_ON_DISCONNECT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type MessengerConnectionHookPayload } from 'src/logic-functions/types/messenger-connection-hook-payload.type';
import { deleteMessengerUnipileAccountLinkedAt } from 'src/logic-functions/utils/messenger-unipile-account-linked-at-kv.util';
import { scheduleMessengerUnipileAccountRemoval } from 'src/logic-functions/utils/schedule-messenger-unipile-account-removal.util';
import { removeMessengerConnectionResources } from 'src/logic-functions/utils/remove-messenger-connection-resources.util';

// getConnection throws for auth-failed connections, which are the ones members
// most often remove, so the Unipile account id is read from the list instead.
const findUnipileAccountId = async (
  connectedAccountId: string,
): Promise<string | null> => {
  const connections = await listConnections({
    providerName: MESSENGER_PROVIDER_NAME,
  });

  return (
    connections.find((connection) => connection.id === connectedAccountId)
      ?.externalAccountId ?? null
  );
};

export const messengerOnDisconnectHandler = async ({
  connectedAccountId,
}: MessengerConnectionHookPayload): Promise<{ success: true }> => {
  const unipileAccountId = await findUnipileAccountId(connectedAccountId);

  try {
    // onConnect and the removal job read this record as a sign-in since the last disconnect
    if (isNonEmptyString(unipileAccountId)) {
      await deleteMessengerUnipileAccountLinkedAt(unipileAccountId);
    }

    // Core deletes the channel and its messages itself when the member also deletes the synced data
    await removeMessengerConnectionResources({
      connectedAccountId,
      unipileAccountId,
      shouldDeleteMessageChannels: false,
    });
  } catch (error) {
    // Core deletes the connection even when this hook fails; the delay lets it go first
    if (isNonEmptyString(unipileAccountId)) {
      await scheduleMessengerUnipileAccountRemoval({
        unipileAccountId,
        connectedAccountId,
        disconnectedAt: new Date().toISOString(),
        delayMs: MESSENGER_UNIPILE_ACCOUNT_REMOVAL_RETRY_DELAYS_MILLISECONDS[0],
      });
    }

    throw error;
  }

  return { success: true };
};

export default defineLogicFunction({
  universalIdentifier: MESSENGER_ON_DISCONNECT_UNIVERSAL_IDENTIFIER,
  name: 'messenger-on-disconnect',
  description:
    'Deletes the Unipile account and the sync state of a removed Messenger connection, and keeps its message channel and messages unless the member deletes the synced data.',
  timeoutSeconds: 30,
  handler: messengerOnDisconnectHandler,
});
