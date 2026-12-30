/* @license Enterprise */

import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { BillingSeatType } from 'src/engine/core-modules/billing/enums/billing-seat-type.enum';
import { findSuspendedSeatPriceOrThrow } from 'src/engine/core-modules/billing/utils/find-suspended-seat-price-or-throw.util';

const buildLinkedPrice = ({
  stripePriceId,
  productKey = BillingProductKey.BASE_PRODUCT,
  seatType = BillingSeatType.SUSPENDED,
}: {
  stripePriceId: string;
  productKey?: BillingProductKey;
  seatType?: BillingSeatType;
}) => ({
  stripePriceId,
  billingProduct: { metadata: { productKey, seatType } },
});

describe('findSuspendedSeatPriceOrThrow', () => {
  it('returns the suspended seat price and ignores prices of other products', () => {
    const suspendedSeatPrice = buildLinkedPrice({
      stripePriceId: 'price_suspended',
    });

    expect(
      findSuspendedSeatPriceOrThrow({
        baseProductPriceId: 'price_base',
        linkedPrices: [
          buildLinkedPrice({
            stripePriceId: 'price_other',
            seatType: BillingSeatType.FULL,
          }),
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
          buildLinkedPrice({ stripePriceId: 'price_first' }),
          buildLinkedPrice({ stripePriceId: 'price_second' }),
        ],
      }),
    ).toThrow('found 2: price_first, price_second');
  });
});
