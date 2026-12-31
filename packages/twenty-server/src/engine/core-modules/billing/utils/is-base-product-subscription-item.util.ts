/* @license Enterprise */

import { type BillingProductMetadata } from 'src/engine/core-modules/billing/types/billing-product-metadata.type';
import { isFullSeatProduct } from 'src/engine/core-modules/billing/utils/is-full-seat-product.util';

export const isBaseProductSubscriptionItem = ({
  billingProduct,
}: {
  billingProduct?: {
    metadata?: Pick<BillingProductMetadata, 'productKey' | 'seatType'> | null;
  } | null;
}): boolean => isFullSeatProduct(billingProduct?.metadata);
