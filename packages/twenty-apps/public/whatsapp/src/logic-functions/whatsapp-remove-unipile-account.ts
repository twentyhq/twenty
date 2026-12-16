import { defineLogicFunction } from 'twenty-sdk/define';
import { listConnections } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { WHATSAPP_PROVIDER_NAME } from 'src/constants/whatsapp-provider-name.constant';
import { WHATSAPP_UNIPILE_ACCOUNT_REMOVAL_RETRY_DELAYS_MILLISECONDS } from 'src/constants/whatsapp-unipile-account-removal-retry-delays-milliseconds.constant';
import { WHATSAPP_REMOVE_UNIPILE_ACCOUNT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type WhatsappRemoveUnipileAccountJobPayload } from 'src/logic-functions/types/whatsapp-remove-unipile-account-job-payload.type';
import { removeWhatsappUnipileAccount } from 'src/logic-functions/utils/remove-whatsapp-unipile-account.util';
import { scheduleWhatsappUnipileAccountRemoval } from 'src/logic-functions/utils/schedule-whatsapp-unipile-account-removal.util';

export const whatsappRemoveUnipileAccountHandler = async ({
  unipileAccountId,
  attempt = 0,
}: WhatsappRemoveUnipileAccountJobPayload): Promise<{
  removed: boolean;
  reason?: string;
}> => {
  const connections = await listConnections({
    providerName: WHATSAPP_PROVIDER_NAME,
  });

  // A connection can be added back with the account before the job runs
  if (
    connections.some(
      (connection) => connection.externalAccountId === unipileAccountId,
    )
  ) {
    return { removed: false, reason: 'Account is in use by a connection' };
  }

  try {
    await removeWhatsappUnipileAccount(unipileAccountId);

    return { removed: true };
  } catch (error) {
    const retryDelayMs =
      WHATSAPP_UNIPILE_ACCOUNT_REMOVAL_RETRY_DELAYS_MILLISECONDS[attempt];

    if (!isDefined(retryDelayMs)) {
      throw error;
    }

    console.warn(
      `[whatsapp] Unipile account ${unipileAccountId} removal failed, retrying in ${retryDelayMs}ms: ${error instanceof Error ? error.message : String(error)}`,
    );

    await scheduleWhatsappUnipileAccountRemoval({
      unipileAccountId,
      attempt: attempt + 1,
      delayMs: retryDelayMs,
    });

    return { removed: false, reason: 'Retry scheduled' };
  }
};

export default defineLogicFunction({
  universalIdentifier: WHATSAPP_REMOVE_UNIPILE_ACCOUNT_UNIVERSAL_IDENTIFIER,
  name: 'whatsapp-remove-unipile-account',
  description:
    'Deletes a Unipile account no WhatsApp connection uses anymore, retrying over a day when Unipile refuses, since Unipile bills every connected account.',
  timeoutSeconds: 15,
  handler: whatsappRemoveUnipileAccountHandler,
});
