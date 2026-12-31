/* @license Enterprise */

import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { BillingSeatType } from 'src/engine/core-modules/billing/enums/billing-seat-type.enum';
import { isSuspendedSeatProduct } from 'src/engine/core-modules/billing/utils/is-suspended-seat-product.util';

describe('isSuspendedSeatProduct', () => {
  it.each([
    {
      metadata: {
        productKey: BillingProductKey.BASE_PRODUCT,
        seatType: BillingSeatType.SUSPENDED,
      },
      expected: true,
    },
    {
      metadata: { productKey: BillingProductKey.BASE_PRODUCT },
      expected: false,
    },
    {
      metadata: {
        productKey: BillingProductKey.BASE_PRODUCT,
        seatType: BillingSeatType.FULL,
      },
      expected: false,
    },
    {
      metadata: {
        productKey: BillingProductKey.RESOURCE_CREDIT,
        seatType: BillingSeatType.SUSPENDED,
      },
      expected: false,
    },
    { metadata: undefined, expected: false },
  ])('returns $expected for $metadata', ({ metadata, expected }) => {
    expect(isSuspendedSeatProduct(metadata)).toBe(expected);
  });
});
