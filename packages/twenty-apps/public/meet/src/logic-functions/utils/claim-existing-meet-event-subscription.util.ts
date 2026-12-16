import { claimMeetEventSubscription } from 'src/logic-functions/utils/claim-meet-event-subscription.util';
import { isMeetEventSubscriptionClaimedByAnotherWorkspace } from 'src/logic-functions/utils/is-meet-event-subscription-claimed-by-another-workspace.util';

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
    if (
      await isMeetEventSubscriptionClaimedByAnotherWorkspace({
        subscriptionName,
        workspaceId,
      })
    ) {
      return false;
    }

    throw error;
  }
};
