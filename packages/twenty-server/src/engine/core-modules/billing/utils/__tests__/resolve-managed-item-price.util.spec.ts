/* @license Enterprise */

import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { resolveManagedItemPrice } from 'src/engine/core-modules/billing/utils/resolve-managed-item-price.util';

const toUpdatePrices = {
  seatItems: [
    {
      productKey: BillingProductKey.FULL_SEAT as const,
      stripePriceId: 'price_base_year',
      quantity: 7,
    },
  ],
  resourceCreditPriceId: 'price_credit_year',
  applicationItems: [],
};

describe('resolveManagedItemPrice', () => {
  it.each([BillingProductKey.FULL_SEAT, BillingProductKey.BASE_PRODUCT])(
    'prices the full seat at the seat count for the %s key',
    (productKey) => {
      expect(resolveManagedItemPrice({ productKey, toUpdatePrices })).toEqual({
        price: 'price_base_year',
        quantity: 7,
      });
    },
  );

  it('prices the resource credit at a single unit', () => {
    expect(
      resolveManagedItemPrice({
        productKey: BillingProductKey.RESOURCE_CREDIT,
        toUpdatePrices,
      }),
    ).toEqual({ price: 'price_credit_year', quantity: 1 });
  });

  it('prices suspended seats at their own price and quantity', () => {
    expect(
      resolveManagedItemPrice({
        productKey: BillingProductKey.SUSPENDED_SEAT,
        toUpdatePrices: {
          ...toUpdatePrices,
          seatItems: [
            ...toUpdatePrices.seatItems,
            {
              productKey: BillingProductKey.SUSPENDED_SEAT as const,
              stripePriceId: 'price_suspended_year',
              quantity: 2,
            },
          ],
        },
      }),
    ).toEqual({ price: 'price_suspended_year', quantity: 2 });
  });

  it('leaves an unresolved product key unmanaged', () => {
    expect(
      resolveManagedItemPrice({ productKey: undefined, toUpdatePrices }),
    ).toBeUndefined();
  });
});
