import { defineLogicFunction } from 'twenty-sdk/define';
import { listConnections } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_PROVIDER_NAME } from 'src/constants/linkedin-provider-name.constant';
import { LINKEDIN_UNIPILE_ACCOUNT_REMOVAL_RETRY_DELAYS_MILLISECONDS } from 'src/constants/linkedin-unipile-account-removal-retry-delays-milliseconds.constant';
import { LINKEDIN_REMOVE_UNIPILE_ACCOUNT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type LinkedinRemoveUnipileAccountJobPayload } from 'src/logic-functions/types/linkedin-remove-unipile-account-job-payload.type';
import { removeLinkedinUnipileAccount } from 'src/logic-functions/utils/remove-linkedin-unipile-account.util';
import { scheduleLinkedinUnipileAccountRemoval } from 'src/logic-functions/utils/schedule-linkedin-unipile-account-removal.util';

export const linkedinRemoveUnipileAccountHandler = async ({
  unipileAccountId,
  attempt = 0,
}: LinkedinRemoveUnipileAccountJobPayload): Promise<{
  removed: boolean;
  reason?: string;
}> => {
  const connections = await listConnections({
    providerName: LINKEDIN_PROVIDER_NAME,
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
    await removeLinkedinUnipileAccount(unipileAccountId);

    return { removed: true };
  } catch (error) {
    const retryDelayMs =
      LINKEDIN_UNIPILE_ACCOUNT_REMOVAL_RETRY_DELAYS_MILLISECONDS[attempt];

    if (!isDefined(retryDelayMs)) {
      throw error;
    }

    console.warn(
      `[linkedin] Unipile account ${unipileAccountId} removal failed, retrying in ${retryDelayMs}ms: ${error instanceof Error ? error.message : String(error)}`,
    );

    await scheduleLinkedinUnipileAccountRemoval({
      unipileAccountId,
      attempt: attempt + 1,
      delayMs: retryDelayMs,
    });

    return { removed: false, reason: 'Retry scheduled' };
  }
};

export default defineLogicFunction({
  universalIdentifier: LINKEDIN_REMOVE_UNIPILE_ACCOUNT_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-remove-unipile-account',
  description:
    'Deletes a Unipile account no LinkedIn connection uses anymore, retrying over a day when Unipile refuses, since Unipile bills every connected account.',
  timeoutSeconds: 15,
  handler: linkedinRemoveUnipileAccountHandler,
});
