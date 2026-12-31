/* @license Enterprise */

import { type BillingSubscriptionItemEntity } from 'src/engine/core-modules/billing/entities/billing-subscription-item.entity';
import { isFullSeatProductKey } from 'src/engine/core-modules/billing/utils/is-full-seat-product-key.util';

export const isFullSeatSubscriptionItem = ({
  billingProduct,
}: Pick<BillingSubscriptionItemEntity, 'billingProduct'>): boolean =>
  isFullSeatProductKey(billingProduct?.metadata?.productKey);
