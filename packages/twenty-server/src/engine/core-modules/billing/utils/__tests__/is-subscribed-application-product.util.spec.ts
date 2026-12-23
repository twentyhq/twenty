/* @license Enterprise */

import { isSubscribedApplicationProduct } from 'src/engine/core-modules/billing/utils/is-subscribed-application-product.util';

const applicationProduct = {
  applicationUniversalIdentifier: '5d1c7e90-3a4b-4f62-8e19-c0b7a2d4f683',
  applicationPriceUniversalIdentifier: 'b7e41d08-2a93-4f5c-8d16-0c9e3b5a7f21',
  stripeProductId: 'prod_accepted_amount',
};

describe('isSubscribedApplicationProduct', () => {
  it('matches the item billed on the same product', () => {
    expect(
      isSubscribedApplicationProduct({
        applicationItem: { stripeProductId: 'prod_accepted_amount' },
        applicationProduct,
      }),
    ).toBe(true);
  });

  it('matches the item billing the same price at the amount of another plan', () => {
    expect(
      isSubscribedApplicationProduct({
        applicationItem: {
          ...applicationProduct,
          stripeProductId: 'prod_plan_amount',
        },
        applicationProduct,
      }),
    ).toBe(true);
  });

  it('does not match another price of the same application', () => {
    expect(
      isSubscribedApplicationProduct({
        applicationItem: {
          ...applicationProduct,
          applicationPriceUniversalIdentifier:
            '0f3a9c1e-7b24-4d58-a6e0-91c2d3b4e5f6',
          stripeProductId: 'prod_other_price',
        },
        applicationProduct,
      }),
    ).toBe(false);
  });

  it('does not match an item on another product that records no price', () => {
    expect(
      isSubscribedApplicationProduct({
        applicationItem: { stripeProductId: 'prod_other' },
        applicationProduct,
      }),
    ).toBe(false);
  });
});
