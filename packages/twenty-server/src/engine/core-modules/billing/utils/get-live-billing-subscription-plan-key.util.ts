/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { type BillingSubscriptionEntity } from 'src/engine/core-modules/billing/entities/billing-subscription.entity';
import { type BillingPlanKey } from 'src/engine/core-modules/billing/enums/billing-plan-key.enum';
import { SubscriptionStatus } from 'src/engine/core-modules/billing/enums/billing-subscription-status.enum';
import { getBillingSubscriptionPlanKey } from 'src/engine/core-modules/billing/utils/get-billing-subscription-plan-key.util';

const LIVE_SUBSCRIPTION_STATUSES: SubscriptionStatus[] = [
  SubscriptionStatus.Active,
  SubscriptionStatus.Trialing,
  SubscriptionStatus.PastDue,
];

export const getLiveBillingSubscriptionPlanKey = (
  billingSubscription:
    | Pick<BillingSubscriptionEntity, 'status' | 'billingSubscriptionItems'>
    | undefined,
): BillingPlanKey | undefined => {
  if (
    !isDefined(billingSubscription) ||
    !LIVE_SUBSCRIPTION_STATUSES.includes(billingSubscription.status)
  ) {
    return undefined;
  }

  return getBillingSubscriptionPlanKey(billingSubscription);
};
