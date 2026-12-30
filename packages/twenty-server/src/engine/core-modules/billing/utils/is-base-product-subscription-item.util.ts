/* @license Enterprise */

import { type BillingSubscriptionItemEntity } from 'src/engine/core-modules/billing/entities/billing-subscription-item.entity';
import { isFullSeatProduct } from 'src/engine/core-modules/billing/utils/is-full-seat-product.util';

export const isBaseProductSubscriptionItem = ({
  billingProduct,
}: Pick<BillingSubscriptionItemEntity, 'billingProduct'>): boolean =>
  isFullSeatProduct(billingProduct?.metadata);
