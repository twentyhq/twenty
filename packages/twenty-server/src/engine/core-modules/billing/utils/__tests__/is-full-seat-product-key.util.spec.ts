/* @license Enterprise */

import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { isFullSeatProductKey } from 'src/engine/core-modules/billing/utils/is-full-seat-product-key.util';

describe('isFullSeatProductKey', () => {
  it.each([
    { productKey: BillingProductKey.FULL_SEAT, expected: true },
    { productKey: BillingProductKey.BASE_PRODUCT, expected: true },
    { productKey: BillingProductKey.RESOURCE_CREDIT, expected: false },
    { productKey: BillingProductKey.APPLICATION, expected: false },
    { productKey: undefined, expected: false },
  ])('returns $expected for $productKey', ({ productKey, expected }) => {
    expect(isFullSeatProductKey(productKey)).toBe(expected);
  });
});
