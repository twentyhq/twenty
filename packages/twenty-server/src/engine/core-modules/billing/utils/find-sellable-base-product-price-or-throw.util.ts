/* @license Enterprise */

import {
  BillingException,
  BillingExceptionCode,
} from 'src/engine/core-modules/billing/billing.exception';
import { type BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { type BillingSeatType } from 'src/engine/core-modules/billing/enums/billing-seat-type.enum';
import { isFullSeatProduct } from 'src/engine/core-modules/billing/utils/is-full-seat-product.util';
import { isSellableCatalogPrice } from 'src/engine/core-modules/billing/utils/is-sellable-catalog-price.util';

type SellableBaseProductPrice = {
  active: boolean;
  stripePriceId: string;
  metadata?: { isLegacy?: string | null } | null;
  billingProduct?: {
    active: boolean;
    metadata: {
      productKey: BillingProductKey;
      seatType?: BillingSeatType;
      isLegacy?: string | null;
    };
  } | null;
};

// More than one match means two sellable packagings are live; refuse rather than charge by row order.
export const findSellableBaseProductPriceOrThrow = <
  TPrice extends SellableBaseProductPrice,
>(
  billingPrices: TPrice[],
): TPrice => {
  const sellableBasePrices = billingPrices.filter(
    (billingPrice) =>
      isFullSeatProduct(billingPrice.billingProduct?.metadata) &&
      isSellableCatalogPrice(billingPrice),
  );

  if (sellableBasePrices.length === 0) {
    throw new BillingException(
      'No sellable base product price found',
      BillingExceptionCode.BILLING_PRICE_NOT_FOUND,
    );
  }

  if (sellableBasePrices.length > 1) {
    throw new BillingException(
      `Expected a single sellable base product price, found ${sellableBasePrices.length}: ${sellableBasePrices
        .map((billingPrice) => billingPrice.stripePriceId)
        .join(
          ', ',
        )}. Mark the superseded product or price with metadata isLegacy=true.`,
      BillingExceptionCode.BILLING_PRICE_INVALID,
    );
  }

  return sellableBasePrices[0];
};
