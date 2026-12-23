/* @license Enterprise */

import { type BillingSubscriptionEntity } from 'src/engine/core-modules/billing/entities/billing-subscription.entity';
import { type BillingPlanKey } from 'src/engine/core-modules/billing/enums/billing-plan-key.enum';
import { isBaseProductSubscriptionItem } from 'src/engine/core-modules/billing/utils/is-base-product-subscription-item.util';

export const getBillingSubscriptionPlanKey = ({
  billingSubscriptionItems,
}: Pick<BillingSubscriptionEntity, 'billingSubscriptionItems'>):
  | BillingPlanKey
  | undefined =>
  billingSubscriptionItems.find(isBaseProductSubscriptionItem)?.billingProduct
    ?.metadata.planKey;
