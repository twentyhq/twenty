/* @license Enterprise */

import { isSubscribedApplicationProduct } from 'src/engine/core-modules/billing/utils/is-subscribed-application-product.util';

const TARGET_APPLICATION_PRODUCT = {
  applicationUniversalIdentifier: '5d1c7e90-3a4b-4f62-8e19-c0b7a2d4f683',
  applicationPriceUniversalIdentifier: 'b7e41d08-2a93-4f5c-8d16-0c9e3b5a7f21',
  billingProduct: { stripeProductId: 'app_price_accepted', billingPrices: [] },
};

describe('isSubscribedApplicationProduct', () => {
  it('matches the item on the product of the accepted amount', () => {
    expect(
      isSubscribedApplicationProduct({
        applicationItem: { stripeProductId: 'app_price_accepted' },
        targetApplicationProduct: TARGET_APPLICATION_PRODUCT,
      }),
    ).toBe(true);
  });

  it('matches the same price billed on the product of a plan amount', () => {
    expect(
      isSubscribedApplicationProduct({
        applicationItem: {
          stripeProductId: 'app_price_plan_amount',
          applicationUniversalIdentifier:
            TARGET_APPLICATION_PRODUCT.applicationUniversalIdentifier,
          applicationPriceUniversalIdentifier:
            TARGET_APPLICATION_PRODUCT.applicationPriceUniversalIdentifier,
        },
        targetApplicationProduct: TARGET_APPLICATION_PRODUCT,
      }),
    ).toBe(true);
  });

  it.each([
    [
      'another price of the application',
      {
        applicationPriceUniversalIdentifier:
          'c1f5a3d2-7b64-4e89-9a10-2d8f6e4b3c57',
      },
    ],
    [
      'the same price of another application',
      {
        applicationUniversalIdentifier: '9a3e5b17-0c8d-4e21-b6f4-71d2c9e0a385',
      },
    ],
    [
      'a product recording no application',
      {
        applicationUniversalIdentifier: undefined,
        applicationPriceUniversalIdentifier: undefined,
      },
    ],
  ])('does not match %s', (_case, overrides) => {
    expect(
      isSubscribedApplicationProduct({
        applicationItem: {
          stripeProductId: 'app_price_other',
          applicationUniversalIdentifier:
            TARGET_APPLICATION_PRODUCT.applicationUniversalIdentifier,
          applicationPriceUniversalIdentifier:
            TARGET_APPLICATION_PRODUCT.applicationPriceUniversalIdentifier,
          ...overrides,
        },
        targetApplicationProduct: TARGET_APPLICATION_PRODUCT,
      }),
    ).toBe(false);
  });
});
