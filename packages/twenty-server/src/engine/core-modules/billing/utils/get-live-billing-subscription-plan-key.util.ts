/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { LIVE_SUBSCRIPTION_STATUSES } from 'src/engine/core-modules/billing/constants/live-subscription-statuses.constant';
import { type BillingSubscriptionEntity } from 'src/engine/core-modules/billing/entities/billing-subscription.entity';
import { type BillingPlanKey } from 'src/engine/core-modules/billing/enums/billing-plan-key.enum';
import { getBillingSubscriptionPlanKey } from 'src/engine/core-modules/billing/utils/get-billing-subscription-plan-key.util';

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
