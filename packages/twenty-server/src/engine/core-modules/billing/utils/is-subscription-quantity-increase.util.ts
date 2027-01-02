/* @license Enterprise */

import { type SubscriptionStripePrices } from 'src/engine/core-modules/billing/types/subscription-stripe-prices.type';
import { getFullSeatItemOrThrow } from 'src/engine/core-modules/billing/utils/get-full-seat-item-or-throw.util';

export const isSubscriptionQuantityIncrease = ({
  currentPrices,
  toUpdatePrices,
}: {
  currentPrices: Pick<
    SubscriptionStripePrices,
    'seatItems' | 'applicationItems'
  >;
  toUpdatePrices: Pick<
    SubscriptionStripePrices,
    'seatItems' | 'applicationItems'
  >;
}): boolean =>
  getFullSeatItemOrThrow(toUpdatePrices.seatItems).quantity >
    getFullSeatItemOrThrow(currentPrices.seatItems).quantity ||
  toUpdatePrices.applicationItems.some(
    ({ stripeProductId, quantity }) =>
      quantity >
      (currentPrices.applicationItems.find(
        (item) => item.stripeProductId === stripeProductId,
      )?.quantity ?? 0),
  );
