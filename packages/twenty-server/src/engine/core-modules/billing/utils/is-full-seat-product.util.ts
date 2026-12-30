/* @license Enterprise */

import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { BillingSeatType } from 'src/engine/core-modules/billing/enums/billing-seat-type.enum';
import { type BillingProductMetadata } from 'src/engine/core-modules/billing/types/billing-product-metadata.type';

export const isFullSeatProduct = (
  metadata:
    | Partial<Pick<BillingProductMetadata, 'productKey' | 'seatType'>>
    | null
    | undefined,
): boolean =>
  metadata?.productKey === BillingProductKey.BASE_PRODUCT &&
  (metadata.seatType ?? BillingSeatType.FULL) === BillingSeatType.FULL;
