/* @license Enterprise */

import { type BillingProductMetadata } from 'src/engine/core-modules/billing/types/billing-product-metadata.type';
import { isFullSeatProductKey } from 'src/engine/core-modules/billing/utils/is-full-seat-product-key.util';

export const isFullSeatSubscriptionItem = ({
  billingProduct,
}: {
  billingProduct?: {
    metadata?: Pick<BillingProductMetadata, 'productKey'> | null;
  } | null;
}): boolean => isFullSeatProductKey(billingProduct?.metadata?.productKey);
