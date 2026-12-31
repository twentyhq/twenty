/* @license Enterprise */

import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';

export const isFullSeatProductKey = (
  productKey: BillingProductKey | null | undefined,
): boolean =>
  productKey === BillingProductKey.FULL_SEAT ||
  productKey === BillingProductKey.BASE_PRODUCT;
