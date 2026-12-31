/* @license Enterprise */

import {
  type SubscriptionUpdate,
  SubscriptionUpdateType,
} from 'src/engine/core-modules/billing/types/billing-subscription-update.type';
import { type SubscriptionStripePrices } from 'src/engine/core-modules/billing/types/subscription-stripe-prices.type';
import { getFullSeatItemOrThrow } from 'src/engine/core-modules/billing/utils/get-full-seat-item-or-throw.util';
import { isSameApplicationItems } from 'src/engine/core-modules/billing/utils/is-same-application-items.util';
import { isSameSeatItems } from 'src/engine/core-modules/billing/utils/is-same-seat-items.util';

export const computeImmediateSubscriptionUpdate = ({
  subscriptionUpdate,
  currentPrices,
  toUpdatePrices,
}: {
  subscriptionUpdate: SubscriptionUpdate;
  currentPrices: SubscriptionStripePrices;
  toUpdatePrices: SubscriptionStripePrices;
}): SubscriptionUpdate | undefined => {
  const currentFullSeatItem = getFullSeatItemOrThrow(currentPrices.seatItems);
  const toUpdateFullSeatItem = getFullSeatItemOrThrow(toUpdatePrices.seatItems);

  if (
    toUpdateFullSeatItem.stripePriceId !== currentFullSeatItem.stripePriceId ||
    toUpdatePrices.resourceCreditPriceId !== currentPrices.resourceCreditPriceId
  ) {
    return subscriptionUpdate;
  }

  if (
    isSameSeatItems({
      currentSeatItems: currentPrices.seatItems,
      toUpdateSeatItems: toUpdatePrices.seatItems,
    }) &&
    isSameApplicationItems({
      currentApplicationItems: currentPrices.applicationItems,
      toUpdateApplicationItems: toUpdatePrices.applicationItems,
    })
  ) {
    return undefined;
  }

  if (subscriptionUpdate.type === SubscriptionUpdateType.APPLICATIONS) {
    return subscriptionUpdate;
  }

  return {
    type: SubscriptionUpdateType.QUANTITIES,
    newSeats: toUpdateFullSeatItem.quantity,
  };
};
