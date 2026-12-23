/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { type BillingSubscriptionEntity } from 'src/engine/core-modules/billing/entities/billing-subscription.entity';
import { type BillingPlanKey } from 'src/engine/core-modules/billing/enums/billing-plan-key.enum';
import { SubscriptionStatus } from 'src/engine/core-modules/billing/enums/billing-subscription-status.enum';
import { isBaseProductSubscriptionItem } from 'src/engine/core-modules/billing/utils/is-base-product-subscription-item.util';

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

  return billingSubscription.billingSubscriptionItems.find(
    isBaseProductSubscriptionItem,
  )?.billingProduct?.metadata.planKey;
};
