import { isNonEmptyString } from '@sniptt/guards';
import { kv } from 'twenty-sdk/logic-function';

import { getMeetEventSubscriptionKey } from 'src/logic-functions/utils/get-meet-event-subscription-key.util';

export const isMeetEventSubscriptionClaimedByAnotherWorkspace = async ({
  subscriptionName,
  workspaceId,
}: {
  subscriptionName: string;
  workspaceId: string;
}): Promise<boolean> => {
  const claimingWorkspaceId = await kv.get<string>(
    getMeetEventSubscriptionKey(subscriptionName),
    { scope: 'SERVER' },
  );

  return (
    isNonEmptyString(claimingWorkspaceId) && claimingWorkspaceId !== workspaceId
  );
};
