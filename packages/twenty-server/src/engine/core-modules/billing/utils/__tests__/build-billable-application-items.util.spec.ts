/* @license Enterprise */

import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { SubscriptionInterval } from 'src/engine/core-modules/billing/enums/billing-subscription-interval.enum';
import { buildBillableApplicationItems } from 'src/engine/core-modules/billing/utils/build-billable-application-items.util';

const APPLICATION_UNIVERSAL_IDENTIFIER = '5d1c7e90-3a4b-4f62-8e19-c0b7a2d4f683';
const PRICE_UNIVERSAL_IDENTIFIER = 'b7e41d08-2a93-4f5c-8d16-0c9e3b5a7f21';

const ONE_INCLUDED_PER_WORKSPACE_MEMBER = JSON.stringify({
  prices: {
    [PRICE_UNIVERSAL_IDENTIFIER]: { includedPerWorkspaceMember: 1 },
  },
});

const buildTargetApplicationProduct = (quantity: number) => ({
  applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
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

const buildBaseBillingProduct = (planApplicationBilling?: string) => ({
  stripeProductId: 'prod_base',
  metadata: {
    productKey: BillingProductKey.BASE_PRODUCT,
    ...(planApplicationBilling
      ? { [`app:${APPLICATION_UNIVERSAL_IDENTIFIER}`]: planApplicationBilling }
      : {}),
  },
});

describe('buildBillableApplicationItems', () => {
  it('does not read the base product metadata when there is nothing to bill', () => {
    expect(
      buildBillableApplicationItems({
        targetApplicationProducts: [],
        workspaceMemberCount: 2,
        subscribedPlanApplicationBilling: null,
        baseBillingProduct: buildBaseBillingProduct('{'),
        interval: SubscriptionInterval.Month,
      }),
    ).toEqual([]);
  });

  it('bills the full quantity when the base product includes nothing', () => {
    expect(
      buildBillableApplicationItems({
        targetApplicationProducts: [buildTargetApplicationProduct(3)],
        workspaceMemberCount: 2,
        subscribedPlanApplicationBilling: null,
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

  it('bills only the quantity above what the base product includes per member', () => {
    expect(
      buildBillableApplicationItems({
        targetApplicationProducts: [buildTargetApplicationProduct(3)],
        workspaceMemberCount: 2,
        subscribedPlanApplicationBilling: null,
        baseBillingProduct: buildBaseBillingProduct(
          ONE_INCLUDED_PER_WORKSPACE_MEMBER,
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

  it('drops an item the members fully cover', () => {
    expect(
      buildBillableApplicationItems({
        targetApplicationProducts: [buildTargetApplicationProduct(2)],
        workspaceMemberCount: 2,
        subscribedPlanApplicationBilling: null,
        baseBillingProduct: buildBaseBillingProduct(
          ONE_INCLUDED_PER_WORKSPACE_MEMBER,
        ),
        interval: SubscriptionInterval.Month,
      }),
    ).toEqual([]);
  });
});
