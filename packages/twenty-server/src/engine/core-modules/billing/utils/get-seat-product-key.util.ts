/* @license Enterprise */

import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { type SeatProductKey } from 'src/engine/core-modules/billing/types/seat-product-key.type';
import { isFullSeatProductKey } from 'src/engine/core-modules/billing/utils/is-full-seat-product-key.util';

export const getSeatProductKey = (
  productKey: BillingProductKey | null | undefined,
): SeatProductKey | undefined => {
  if (isFullSeatProductKey(productKey)) {
    return BillingProductKey.FULL_SEAT;
  }

  return productKey === BillingProductKey.SUSPENDED_SEAT
    ? BillingProductKey.SUSPENDED_SEAT
    : undefined;
};
