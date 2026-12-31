/* @license Enterprise */

import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { findSuspendedSeatPriceOrThrow } from 'src/engine/core-modules/billing/utils/find-suspended-seat-price-or-throw.util';

const buildLinkedPrice = ({
  stripePriceId,
  productKey = BillingProductKey.SUSPENDED_SEAT,
}: {
  stripePriceId: string;
  productKey?: BillingProductKey;
}) => ({ stripePriceId, billingProduct: { metadata: { productKey } } });

describe('findSuspendedSeatPriceOrThrow', () => {
  it('returns the suspended seat price and ignores prices of other products', () => {
    const suspendedSeatPrice = buildLinkedPrice({
      stripePriceId: 'price_suspended',
    });

    expect(
      findSuspendedSeatPriceOrThrow({
        fullSeatPriceId: 'price_full',
        linkedPrices: [
          buildLinkedPrice({
            stripePriceId: 'price_other',
            productKey: BillingProductKey.APPLICATION,
          }),
          suspendedSeatPrice,
        ],
      }),
    ).toBe(suspendedSeatPrice);
  });

  it('returns nothing when no suspended seat price is linked to the full seat price', () => {
    expect(
      findSuspendedSeatPriceOrThrow({
        fullSeatPriceId: 'price_full',
        linkedPrices: [],
      }),
    ).toBeUndefined();
  });

  it('throws rather than picking one of several linked prices', () => {
    expect(() =>
      findSuspendedSeatPriceOrThrow({
        fullSeatPriceId: 'price_full',
        linkedPrices: [
          buildLinkedPrice({ stripePriceId: 'price_first' }),
          buildLinkedPrice({ stripePriceId: 'price_second' }),
        ],
      }),
    ).toThrow('found 2: price_first, price_second');
  });
});
