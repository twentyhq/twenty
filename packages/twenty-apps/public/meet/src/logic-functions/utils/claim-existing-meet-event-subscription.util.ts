import { isNonEmptyString } from '@sniptt/guards';
import { kv } from 'twenty-sdk/logic-function';

import { claimMeetEventSubscription } from 'src/logic-functions/utils/claim-meet-event-subscription.util';
import { getMeetEventSubscriptionKey } from 'src/logic-functions/utils/get-meet-event-subscription-key.util';

export const claimExistingMeetEventSubscription = async ({
  subscriptionName,
  workspaceId,
}: {
  subscriptionName: string;
  workspaceId: string;
}): Promise<boolean> => {
  try {
    await claimMeetEventSubscription(subscriptionName);

    return true;
  } catch (error) {
    const claimingWorkspaceId = await kv.get<string>(
      getMeetEventSubscriptionKey(subscriptionName),
      { scope: 'SERVER' },
    );

    if (
      isNonEmptyString(claimingWorkspaceId) &&
      claimingWorkspaceId !== workspaceId
    ) {
      return false;
    }

    throw error;
  }
};
