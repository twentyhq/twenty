import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import { listConnections } from 'twenty-sdk/logic-function';

import { WHATSAPP_PROVIDER_NAME } from 'src/constants/whatsapp-provider-name.constant';
import { WHATSAPP_UNIPILE_ACCOUNT_REMOVAL_RETRY_DELAYS_MILLISECONDS } from 'src/constants/whatsapp-unipile-account-removal-retry-delays-milliseconds.constant';
import { WHATSAPP_ON_DISCONNECT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type WhatsappConnectionHookPayload } from 'src/logic-functions/types/whatsapp-connection-hook-payload.type';
import { deleteWhatsappUnipileAccountLinkedAt } from 'src/logic-functions/utils/whatsapp-unipile-account-linked-at-kv.util';
import { scheduleWhatsappUnipileAccountRemoval } from 'src/logic-functions/utils/schedule-whatsapp-unipile-account-removal.util';
import { removeWhatsappConnectionResources } from 'src/logic-functions/utils/remove-whatsapp-connection-resources.util';

// getConnection throws for auth-failed connections, which are the ones members
// most often remove, so the Unipile account id is read from the list instead.
const findUnipileAccountId = async (
  connectedAccountId: string,
): Promise<string | null> => {
  const connections = await listConnections({
    providerName: WHATSAPP_PROVIDER_NAME,
  });

  return (
    connections.find((connection) => connection.id === connectedAccountId)
      ?.externalAccountId ?? null
  );
};

export const whatsappOnDisconnectHandler = async ({
  connectedAccountId,
}: WhatsappConnectionHookPayload): Promise<{ success: true }> => {
  const unipileAccountId = await findUnipileAccountId(connectedAccountId);

  try {
    // onConnect and the removal job read this record as a sign-in since the last disconnect
    if (isNonEmptyString(unipileAccountId)) {
      await deleteWhatsappUnipileAccountLinkedAt(unipileAccountId);
    }

    // Core deletes the channel and its messages itself when the member also deletes the synced data
    await removeWhatsappConnectionResources({
      connectedAccountId,
      unipileAccountId,
      shouldDeleteMessageChannels: false,
    });
  } catch (error) {
    // Core deletes the connection even when this hook fails; the delay lets it go first
    if (isNonEmptyString(unipileAccountId)) {
      await scheduleWhatsappUnipileAccountRemoval({
        unipileAccountId,
        connectedAccountId,
        disconnectedAt: new Date().toISOString(),
        delayMs: WHATSAPP_UNIPILE_ACCOUNT_REMOVAL_RETRY_DELAYS_MILLISECONDS[0],
      });
    }

    throw error;
  }

  return { success: true };
};

export default defineLogicFunction({
  universalIdentifier: WHATSAPP_ON_DISCONNECT_UNIVERSAL_IDENTIFIER,
  name: 'whatsapp-on-disconnect',
  description:
    'Deletes the Unipile account and the sync state of a removed WhatsApp connection, and keeps its message channel and messages unless the member deletes the synced data.',
  timeoutSeconds: 30,
  handler: whatsappOnDisconnectHandler,
});
