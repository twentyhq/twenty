/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { type SubscriptionStripePrices } from 'src/engine/core-modules/billing/types/subscription-stripe-prices.type';
import { getSeatProductKey } from 'src/engine/core-modules/billing/utils/get-seat-product-key.util';

export const resolveManagedItemPrice = ({
  productKey,
  toUpdatePrices,
}: {
  productKey: BillingProductKey | undefined | null;
  toUpdatePrices: SubscriptionStripePrices;
}): { price: string; quantity: number } | undefined => {
  if (productKey === BillingProductKey.RESOURCE_CREDIT) {
    return { price: toUpdatePrices.resourceCreditPriceId, quantity: 1 };
  }

  const seatProductKey = getSeatProductKey(productKey);
  const seatItem = toUpdatePrices.seatItems.find(
    (item) => item.productKey === seatProductKey,
  );

  return isDefined(seatItem)
    ? { price: seatItem.stripePriceId, quantity: seatItem.quantity }
    : undefined;
};
