/* @license Enterprise */

import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { isSubscriptionQuantityIncrease } from 'src/engine/core-modules/billing/utils/is-subscription-quantity-increase.util';

const applicationItem = {
  stripeProductId: 'prod_application',
  stripePriceId: 'price_application_month',
  quantity: 3,
};

const currentPrices = {
  seatItems: [
    {
      productKey: BillingProductKey.FULL_SEAT as const,
      stripePriceId: 'price_base_month',
      quantity: 3,
    },
  ],
  resourceCreditPriceId: 'price_credit_month',
  applicationItems: [applicationItem],
};

describe('isSubscriptionQuantityIncrease', () => {
  it.each([
    [
      'seats go up',
      {
        seatItems: [
          {
            productKey: BillingProductKey.FULL_SEAT as const,
            stripePriceId: 'price_base_month',
            quantity: 4,
          },
        ],
      },
    ],
    [
      'an application item quantity goes up',
      { applicationItems: [{ ...applicationItem, quantity: 4 }] },
    ],
    [
      'an application item is added',
      {
        applicationItems: [
          applicationItem,
          { ...applicationItem, stripeProductId: 'prod_other_application' },
        ],
      },
    ],
  ])('is true when %s', (_, toUpdate) => {
    expect(
      isSubscriptionQuantityIncrease({
        currentPrices,
        toUpdatePrices: { ...currentPrices, ...toUpdate },
      }),
    ).toBe(true);
  });

  it.each([
    ['nothing changes', {}],
    [
      'seats go down',
      {
        seatItems: [
          {
            productKey: BillingProductKey.FULL_SEAT as const,
            stripePriceId: 'price_base_month',
            quantity: 2,
          },
        ],
      },
    ],
    [
      'a seat moves from full to suspended',
      {
        seatItems: [
          {
            productKey: BillingProductKey.FULL_SEAT as const,
            stripePriceId: 'price_base_month',
            quantity: 2,
          },
          {
            productKey: BillingProductKey.SUSPENDED_SEAT as const,
            stripePriceId: 'price_suspended_month',
            quantity: 1,
          },
        ],
      },
    ],
    ['an application item is removed', { applicationItems: [] }],
  ])('is false when %s', (_, toUpdate) => {
    expect(
      isSubscriptionQuantityIncrease({
        currentPrices,
        toUpdatePrices: { ...currentPrices, ...toUpdate },
      }),
    ).toBe(false);
  });
});
