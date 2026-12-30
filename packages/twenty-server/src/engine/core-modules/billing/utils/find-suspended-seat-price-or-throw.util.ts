/* @license Enterprise */

import {
  BillingException,
  BillingExceptionCode,
} from 'src/engine/core-modules/billing/billing.exception';
import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';

type LinkedPrice = {
  stripePriceId: string;
  billingProduct?: { metadata: { productKey: BillingProductKey } } | null;
};

export const findSuspendedSeatPriceOrThrow = <TPrice extends LinkedPrice>({
  baseProductPriceId,
  linkedPrices,
}: {
  baseProductPriceId: string;
  linkedPrices: TPrice[];
}): TPrice => {
  const suspendedSeatPrices = linkedPrices.filter(
    ({ billingProduct }) =>
      billingProduct?.metadata.productKey === BillingProductKey.SUSPENDED_SEAT,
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
