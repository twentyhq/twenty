/* @license Enterprise */

import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { type SeatSubscriptionItem } from 'src/engine/core-modules/billing/types/subscription-stripe-prices.type';

export const updateFullSeatQuantity = ({
  seatItems,
  quantity,
}: {
  seatItems: SeatSubscriptionItem[];
  quantity: number;
}): SeatSubscriptionItem[] =>
  seatItems.map((seatItem) =>
    seatItem.productKey === BillingProductKey.FULL_SEAT
      ? { ...seatItem, quantity }
      : seatItem,
  );
