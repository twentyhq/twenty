/* @license Enterprise */

import {
  BillingException,
  BillingExceptionCode,
} from 'src/engine/core-modules/billing/billing.exception';
import { type BillingProductMetadata } from 'src/engine/core-modules/billing/types/billing-product-metadata.type';
import { isSuspendedSeatProduct } from 'src/engine/core-modules/billing/utils/is-suspended-seat-product.util';

type LinkedPrice = {
  stripePriceId: string;
  billingProduct?: {
    metadata: Pick<BillingProductMetadata, 'productKey' | 'seatType'>;
  } | null;
};

export const findSuspendedSeatPriceOrThrow = <TPrice extends LinkedPrice>({
  baseProductPriceId,
  linkedPrices,
}: {
  baseProductPriceId: string;
  linkedPrices: TPrice[];
}): TPrice => {
  const suspendedSeatPrices = linkedPrices.filter(({ billingProduct }) =>
    isSuspendedSeatProduct(billingProduct?.metadata),
  );

  if (suspendedSeatPrices.length === 0) {
    throw new BillingException(
      `No active suspended seat price for base price ${baseProductPriceId}`,
      BillingExceptionCode.BILLING_PRICE_NOT_FOUND,
    );
  }

  if (suspendedSeatPrices.length > 1) {
    throw new BillingException(
      `Expected a single active suspended seat price for base price ${baseProductPriceId}, found ${suspendedSeatPrices.length}: ${suspendedSeatPrices
        .map(({ stripePriceId }) => stripePriceId)
        .join(', ')}`,
      BillingExceptionCode.BILLING_PRICE_INVALID,
    );
  }

  return suspendedSeatPrices[0];
};
