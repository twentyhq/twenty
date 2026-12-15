import { defineLogicFunction } from 'twenty-sdk/define';
import { listConnections } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { INSTAGRAM_PROVIDER_NAME } from 'src/constants/instagram-provider-name.constant';
import { INSTAGRAM_UNIPILE_ACCOUNT_REMOVAL_RETRY_DELAYS_MILLISECONDS } from 'src/constants/instagram-unipile-account-removal-retry-delays-milliseconds.constant';
import { INSTAGRAM_REMOVE_UNIPILE_ACCOUNT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type InstagramRemoveUnipileAccountJobPayload } from 'src/logic-functions/types/instagram-remove-unipile-account-job-payload.type';
import { removeInstagramUnipileAccount } from 'src/logic-functions/utils/remove-instagram-unipile-account.util';
import { scheduleInstagramUnipileAccountRemoval } from 'src/logic-functions/utils/schedule-instagram-unipile-account-removal.util';

export const instagramRemoveUnipileAccountHandler = async ({
  unipileAccountId,
  attempt = 0,
}: InstagramRemoveUnipileAccountJobPayload): Promise<{
  removed: boolean;
  reason?: string;
}> => {
  const connections = await listConnections({
    providerName: INSTAGRAM_PROVIDER_NAME,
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
    await removeInstagramUnipileAccount(unipileAccountId);

    return { removed: true };
  } catch (error) {
    const retryDelayMs =
      INSTAGRAM_UNIPILE_ACCOUNT_REMOVAL_RETRY_DELAYS_MILLISECONDS[attempt];

    if (!isDefined(retryDelayMs)) {
      throw error;
    }

    console.warn(
      `[instagram] Unipile account ${unipileAccountId} removal failed, retrying in ${retryDelayMs}ms: ${error instanceof Error ? error.message : String(error)}`,
    );

    await scheduleInstagramUnipileAccountRemoval({
      unipileAccountId,
      attempt: attempt + 1,
      delayMs: retryDelayMs,
    });

    return { removed: false, reason: 'Retry scheduled' };
  }
};

export default defineLogicFunction({
  universalIdentifier: INSTAGRAM_REMOVE_UNIPILE_ACCOUNT_UNIVERSAL_IDENTIFIER,
  name: 'instagram-remove-unipile-account',
  description:
    'Deletes a Unipile account no Instagram connection uses anymore, retrying over a day when Unipile refuses, since Unipile bills every connected account.',
  timeoutSeconds: 15,
  handler: instagramRemoveUnipileAccountHandler,
});
