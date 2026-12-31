/* @license Enterprise */

import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { BillingSeatType } from 'src/engine/core-modules/billing/enums/billing-seat-type.enum';
import { isFullSeatProduct } from 'src/engine/core-modules/billing/utils/is-full-seat-product.util';

describe('isFullSeatProduct', () => {
  it.each([
    {
      metadata: { productKey: BillingProductKey.BASE_PRODUCT },
      expected: true,
    },
    {
      metadata: {
        productKey: BillingProductKey.BASE_PRODUCT,
        seatType: BillingSeatType.FULL,
      },
      expected: true,
    },
    {
      metadata: {
        productKey: BillingProductKey.BASE_PRODUCT,
        seatType: BillingSeatType.SUSPENDED,
      },
      expected: false,
    },
    {
      metadata: { productKey: BillingProductKey.RESOURCE_CREDIT },
      expected: false,
    },
    { metadata: undefined, expected: false },
  ])('returns $expected for $metadata', ({ metadata, expected }) => {
    expect(isFullSeatProduct(metadata)).toBe(expected);
  });
});
