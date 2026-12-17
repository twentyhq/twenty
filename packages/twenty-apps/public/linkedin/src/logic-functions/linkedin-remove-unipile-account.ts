import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  listConnections,
  listMessageChannels,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_PROVIDER_NAME } from 'src/constants/linkedin-provider-name.constant';
import { LINKEDIN_UNIPILE_ACCOUNT_REMOVAL_RETRY_DELAYS_MILLISECONDS } from 'src/constants/linkedin-unipile-account-removal-retry-delays-milliseconds.constant';
import { LINKEDIN_REMOVE_UNIPILE_ACCOUNT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type LinkedinRemoveUnipileAccountJobPayload } from 'src/logic-functions/types/linkedin-remove-unipile-account-job-payload.type';
import { getLinkedinUnipileAccountLinkedAt } from 'src/logic-functions/utils/linkedin-unipile-account-linked-at-kv.util';
import { removeLinkedinUnipileAccount } from 'src/logic-functions/utils/remove-linkedin-unipile-account.util';
import { scheduleLinkedinUnipileAccountRemoval } from 'src/logic-functions/utils/schedule-linkedin-unipile-account-removal.util';

const RECONNECT_GRACE_MILLISECONDS = 15 * 60 * 1000;

// Core can still discard a sign-in after its callback recorded the link, so the link
// only holds the account while the onConnect of a reconnect may not have resumed the sync
const getReconnectGraceLeftMilliseconds = async ({
  unipileAccountId,
  disconnectedAt,
}: Pick<
  LinkedinRemoveUnipileAccountJobPayload,
  'unipileAccountId' | 'disconnectedAt'
>): Promise<number> => {
  const linkedAt = await getLinkedinUnipileAccountLinkedAt(unipileAccountId);

  if (
    !isNonEmptyString(disconnectedAt) ||
    !isNonEmptyString(linkedAt) ||
    Date.parse(linkedAt) <= Date.parse(disconnectedAt)
  ) {
    return 0;
  }

  return Math.max(
    Date.parse(linkedAt) + RECONNECT_GRACE_MILLISECONDS - Date.now(),
    0,
  );
};

// A disconnected connection stays listed with the sync of its channels disabled, and a reconnect reuses its id
const isUnipileAccountInUse = async ({
  unipileAccountId,
  connectedAccountId,
}: Pick<
  LinkedinRemoveUnipileAccountJobPayload,
  'unipileAccountId' | 'connectedAccountId'
>): Promise<boolean> => {
  const connectionIds = (
    await listConnections({ providerName: LINKEDIN_PROVIDER_NAME })
  )
    .filter(
      (connection) =>
        connection.externalAccountId === unipileAccountId &&
        !isDefined(connection.authFailedAt),
    )
    .map(({ id }) => id);

  if (!isNonEmptyArray(connectionIds)) {
    return false;
  }

  const channels = await listMessageChannels();

  return connectionIds.some((connectionId) => {
    const connectionChannels = channels.filter(
      (channel) => channel.connectedAccountId === connectionId,
    );

    // Another connection added with the account has no channel until its onConnect runs
    return (
      connectionChannels.some(({ isSyncEnabled }) => isSyncEnabled) ||
      (connectionId !== connectedAccountId &&
        !isNonEmptyArray(connectionChannels))
    );
  });
};

export const linkedinRemoveUnipileAccountHandler = async ({
  unipileAccountId,
  connectedAccountId,
  disconnectedAt,
  attempt = 0,
}: LinkedinRemoveUnipileAccountJobPayload): Promise<{
  removed: boolean;
  reason?: string;
}> => {
  if (await isUnipileAccountInUse({ unipileAccountId, connectedAccountId })) {
    return { removed: false, reason: 'Account is in use by a connection' };
  }

  const reconnectGraceLeftMilliseconds =
    await getReconnectGraceLeftMilliseconds({
      unipileAccountId,
      disconnectedAt,
    });

  if (reconnectGraceLeftMilliseconds > 0) {
    await scheduleLinkedinUnipileAccountRemoval({
      unipileAccountId,
      connectedAccountId,
      disconnectedAt,
      attempt: attempt + 1,
      delayMs: reconnectGraceLeftMilliseconds,
    });

    return { removed: false, reason: 'Waiting for the reconnect to finish' };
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
      connectedAccountId,
      disconnectedAt,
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
