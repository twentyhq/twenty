/* @license Enterprise */

import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { SubscriptionInterval } from 'src/engine/core-modules/billing/enums/billing-subscription-interval.enum';
import { buildBillableApplicationItems } from 'src/engine/core-modules/billing/utils/build-billable-application-items.util';

const PRICE_UNIVERSAL_IDENTIFIER = 'b7e41d08-2a93-4f5c-8d16-0c9e3b5a7f21';

const buildTargetApplicationProduct = (quantity: number) => ({
  applicationPriceUniversalIdentifier: PRICE_UNIVERSAL_IDENTIFIER,
  billingProduct: {
    stripeProductId: 'prod_application',
    billingPrices: [
      {
        stripePriceId: 'price_application_month',
        interval: SubscriptionInterval.Month,
        active: true,
        metadata: {},
      },
    ],
  },
  quantity,
});

const buildBaseBillingProduct = (
  includedApplicationPricesPerSeat?: string,
) => ({
  stripeProductId: 'prod_base',
  metadata: {
    productKey: BillingProductKey.BASE_PRODUCT,
    includedApplicationPricesPerSeat,
  },
});

describe('buildBillableApplicationItems', () => {
  it('bills the full quantity when the base product includes nothing', () => {
    expect(
      buildBillableApplicationItems({
        targetApplicationProducts: [buildTargetApplicationProduct(3)],
        seats: 2,
        baseBillingProduct: buildBaseBillingProduct(),
        interval: SubscriptionInterval.Month,
      }),
    ).toEqual([
      {
        stripeProductId: 'prod_application',
        stripePriceId: 'price_application_month',
        quantity: 3,
      },
    ]);
  });

  it('bills only the quantity above what the base product includes per seat', () => {
    expect(
      buildBillableApplicationItems({
        targetApplicationProducts: [buildTargetApplicationProduct(3)],
        seats: 2,
        baseBillingProduct: buildBaseBillingProduct(
          JSON.stringify({ [PRICE_UNIVERSAL_IDENTIFIER]: 1 }),
        ),
        interval: SubscriptionInterval.Month,
      }),
    ).toEqual([
      {
        stripeProductId: 'prod_application',
        stripePriceId: 'price_application_month',
        quantity: 1,
      },
    ]);
  });

  it('drops an item the seats fully cover', () => {
    expect(
      buildBillableApplicationItems({
        targetApplicationProducts: [buildTargetApplicationProduct(2)],
        seats: 2,
        baseBillingProduct: buildBaseBillingProduct(
          JSON.stringify({ [PRICE_UNIVERSAL_IDENTIFIER]: 1 }),
        ),
        interval: SubscriptionInterval.Month,
      }),
    ).toEqual([]);
  });
});
