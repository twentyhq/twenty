/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { type BillingProductMetadata } from 'src/engine/core-modules/billing/types/billing-product-metadata.type';
import { type SubscriptionStripePrices } from 'src/engine/core-modules/billing/types/subscription-stripe-prices.type';
import { isFullSeatProduct } from 'src/engine/core-modules/billing/utils/is-full-seat-product.util';
import { isSuspendedSeatProduct } from 'src/engine/core-modules/billing/utils/is-suspended-seat-product.util';

export const resolveManagedItemPrice = ({
  productMetadata,
  toUpdatePrices,
}: {
  productMetadata:
    | Pick<BillingProductMetadata, 'productKey' | 'seatType'>
    | null
    | undefined;
  toUpdatePrices: SubscriptionStripePrices;
}): { price: string; quantity: number } | undefined => {
  if (isFullSeatProduct(productMetadata)) {
    return {
      price: toUpdatePrices.baseProductPriceId,
      quantity: toUpdatePrices.seats,
    };
  }

  if (
    isSuspendedSeatProduct(productMetadata) &&
    isDefined(toUpdatePrices.suspendedSeatItem)
  ) {
    return {
      price: toUpdatePrices.suspendedSeatItem.stripePriceId,
      quantity: toUpdatePrices.suspendedSeatItem.quantity,
    };
  }

  if (productMetadata?.productKey === BillingProductKey.RESOURCE_CREDIT) {
    return { price: toUpdatePrices.resourceCreditPriceId, quantity: 1 };
  }

  return undefined;
};
