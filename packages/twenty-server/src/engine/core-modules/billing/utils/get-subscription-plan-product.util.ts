/* @license Enterprise */

import { type BillingSubscriptionItemEntity } from 'src/engine/core-modules/billing/entities/billing-subscription-item.entity';
import { isFullSeatSubscriptionItem } from 'src/engine/core-modules/billing/utils/is-full-seat-subscription-item.util';

export const getSubscriptionPlanProduct = (
  billingSubscriptionItems: Pick<
    BillingSubscriptionItemEntity,
    'billingProduct'
  >[],
): BillingSubscriptionItemEntity['billingProduct'] | undefined =>
  billingSubscriptionItems.find(isFullSeatSubscriptionItem)?.billingProduct;
