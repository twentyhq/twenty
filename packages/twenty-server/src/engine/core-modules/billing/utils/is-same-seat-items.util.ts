/* @license Enterprise */

import { type SeatSubscriptionItem } from 'src/engine/core-modules/billing/types/subscription-stripe-prices.type';

export const isSameSeatItems = ({
  currentSeatItems,
  toUpdateSeatItems,
}: {
  currentSeatItems: SeatSubscriptionItem[];
  toUpdateSeatItems: SeatSubscriptionItem[];
}): boolean =>
  currentSeatItems.length === toUpdateSeatItems.length &&
  currentSeatItems.every(({ productKey, stripePriceId, quantity }) =>
    toUpdateSeatItems.some(
      (item) =>
        item.productKey === productKey &&
        item.stripePriceId === stripePriceId &&
        item.quantity === quantity,
    ),
  );
