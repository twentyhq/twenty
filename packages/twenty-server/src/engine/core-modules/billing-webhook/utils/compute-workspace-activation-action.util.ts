/* @license Enterprise */

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type WorkspaceActivationSubscription } from 'src/engine/core-modules/billing-webhook/types/workspace-activation-subscription.type';
import { getSubscriptionStatus } from 'src/engine/core-modules/billing-webhook/utils/transform-stripe-subscription-event-to-database-subscription.util';
import { WORKSPACE_ACTIVATING_SUBSCRIPTION_STATUSES } from 'src/engine/core-modules/billing/constants/workspace-activating-subscription-statuses.constant';
import { SubscriptionStatus } from 'src/engine/core-modules/billing/enums/billing-subscription-status.enum';

type WorkspaceActivationAction = 'suspend' | 'reactivate' | 'none';

const ONE_DAY_IN_SECONDS = 60 * 60 * 24;

const SUSPENDING_SUBSCRIPTION_STATUSES = [
  SubscriptionStatus.Canceled,
  SubscriptionStatus.Unpaid,
];

export const computeWorkspaceActivationAction = ({
  subscriptions,
  subscriptionIdsWithExhaustedInvoice,
  nowInSeconds,
}: {
  subscriptions: WorkspaceActivationSubscription[];
  subscriptionIdsWithExhaustedInvoice: Set<string>;
  nowInSeconds: number;
}): WorkspaceActivationAction => {
  if (!isNonEmptyArray(subscriptions)) {
    return 'none';
  }

  const isSuspending = (subscription: WorkspaceActivationSubscription) => {
    const status = getSubscriptionStatus(subscription.status);

    if (
      SUSPENDING_SUBSCRIPTION_STATUSES.includes(status) ||
      subscriptionIdsWithExhaustedInvoice.has(subscription.id)
    ) {
      return true;
    }

    const timeSinceTrialEnd = nowInSeconds - (subscription.trial_end || 0);
    const hasTrialJustEnded =
      timeSinceTrialEnd > 0 && timeSinceTrialEnd < ONE_DAY_IN_SECONDS;

    const canceledDuringTrial =
      subscription.cancel_at_period_end &&
      isDefined(subscription.canceled_at) &&
      isDefined(subscription.trial_end) &&
      subscription.canceled_at <= subscription.trial_end;

    return (
      hasTrialJustEnded &&
      (status === SubscriptionStatus.PastDue || canceledDuringTrial)
    );
  };

  const isActivating = (subscription: WorkspaceActivationSubscription) =>
    WORKSPACE_ACTIVATING_SUBSCRIPTION_STATUSES.includes(
      getSubscriptionStatus(subscription.status),
    ) && !subscriptionIdsWithExhaustedInvoice.has(subscription.id);

  if (subscriptions.every(isSuspending)) {
    return 'suspend';
  }

  if (subscriptions.some(isActivating)) {
    return 'reactivate';
  }

  return 'none';
};
