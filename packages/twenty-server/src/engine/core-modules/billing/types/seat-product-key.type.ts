/* @license Enterprise */

import { type BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';

export type SeatProductKey =
  | BillingProductKey.FULL_SEAT
  | BillingProductKey.SUSPENDED_SEAT;
