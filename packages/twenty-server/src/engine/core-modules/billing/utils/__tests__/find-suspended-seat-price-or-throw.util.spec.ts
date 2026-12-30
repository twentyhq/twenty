/* @license Enterprise */

import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { findSuspendedSeatPriceOrThrow } from 'src/engine/core-modules/billing/utils/find-suspended-seat-price-or-throw.util';

const buildLinkedPrice = (
  stripePriceId: string,
  productKey = BillingProductKey.SUSPENDED_SEAT,
) => ({ stripePriceId, billingProduct: { metadata: { productKey } } });

describe('findSuspendedSeatPriceOrThrow', () => {
  it('returns the suspended seat price and ignores prices of other products', () => {
    const suspendedSeatPrice = buildLinkedPrice('price_suspended');

    expect(
      findSuspendedSeatPriceOrThrow({
        baseProductPriceId: 'price_base',
        linkedPrices: [
          buildLinkedPrice('price_other', BillingProductKey.APPLICATION),
          suspendedSeatPrice,
        ],
      }),
    ).toBe(suspendedSeatPrice);
  });

  it('throws when no suspended seat price is linked to the base price', () => {
    expect(() =>
      findSuspendedSeatPriceOrThrow({
        baseProductPriceId: 'price_base',
        linkedPrices: [],
      }),
    ).toThrow('No active suspended seat price for base price price_base');
  });

  it('throws rather than picking one of several linked prices', () => {
    expect(() =>
      findSuspendedSeatPriceOrThrow({
        baseProductPriceId: 'price_base',
        linkedPrices: [
          buildLinkedPrice('price_first'),
          buildLinkedPrice('price_second'),
        ],
      }),
    ).toThrow('found 2: price_first, price_second');
  });
});
