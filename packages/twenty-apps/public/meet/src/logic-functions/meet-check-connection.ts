import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  type CheckConnectionPayload,
  type CheckConnectionResult,
  getConnection,
  kv,
  type LogicFunctionExecutionContext,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { MEET_CHECK_CONNECTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { findMeetEventSubscription } from 'src/logic-functions/utils/find-meet-event-subscription.util';
import { getConnectionAccessTokenOrThrow } from 'src/logic-functions/utils/get-connection-access-token-or-throw.util';
import { getMeetConnectionSubscriptionKey } from 'src/logic-functions/utils/get-meet-connection-subscription-key.util';
import { isMeetEventSubscriptionClaimedByAnotherWorkspace } from 'src/logic-functions/utils/is-meet-event-subscription-claimed-by-another-workspace.util';

const CONNECTED: CheckConnectionResult = { status: 'OK' };

const LIVE_EVENTS_SENT_TO_ANOTHER_WORKSPACE: CheckConnectionResult = {
  status: 'INFO',
  title: 'Calls can take up to a day to appear',
  description:
    'Google sends live meeting updates for an account to one workspace only, and another workspace connected this account first.',
};

const ACCOUNT_NOT_IDENTIFIED: CheckConnectionResult = {
  status: 'WARNING',
  title: 'Reconnect this Google account',
  description:
    'Twenty does not know which Google account this connection belongs to, so its calls are not imported live.',
};

export const meetCheckConnectionHandler = async (
  { connectedAccountId }: CheckConnectionPayload,
  context: Pick<LogicFunctionExecutionContext, 'workspaceId'>,
): Promise<CheckConnectionResult> => {
  const subscriptionName = await kv.get<string>(
    getMeetConnectionSubscriptionKey(connectedAccountId),
  );

  if (isNonEmptyString(subscriptionName)) {
    return CONNECTED;
  }

  const connection = await getConnection(connectedAccountId);
  const googleUserId = connection.externalAccountId;

  if (!isNonEmptyString(googleUserId)) {
    return ACCOUNT_NOT_IDENTIFIED;
  }

  const existingSubscription = await findMeetEventSubscription({
    accessToken: getConnectionAccessTokenOrThrow(connection),
    googleUserId,
  });

  if (
    isDefined(existingSubscription) &&
    (await isMeetEventSubscriptionClaimedByAnotherWorkspace({
      subscriptionName: existingSubscription.name,
      workspaceId: context.workspaceId,
    }))
  ) {
    return LIVE_EVENTS_SENT_TO_ANOTHER_WORKSPACE;
  }

  return CONNECTED;
};

export default defineLogicFunction({
  universalIdentifier: MEET_CHECK_CONNECTION_UNIVERSAL_IDENTIFIER,
  name: 'meet-check-connection',
  description:
    'Tells a member when another workspace receives the live Google Meet events of their account.',
  timeoutSeconds: 10,
  handler: meetCheckConnectionHandler,
});
