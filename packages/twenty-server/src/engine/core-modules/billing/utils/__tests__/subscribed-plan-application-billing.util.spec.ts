/* @license Enterprise */

import { BillingPlanKey } from 'src/engine/core-modules/billing/enums/billing-plan-key.enum';
import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { computeSubscribedPlanApplicationBilling } from 'src/engine/core-modules/billing/utils/compute-subscribed-plan-application-billing.util';
import { getPlanApplicationBillingOrThrow } from 'src/engine/core-modules/billing/utils/get-plan-application-billing-or-throw.util';

const APPLICATION_UNIVERSAL_IDENTIFIER = '5d1c7e90-3a4b-4f62-8e19-c0b7a2d4f683';
const METADATA_KEY = `app:${APPLICATION_UNIVERSAL_IDENTIFIER}`;
const PRICE_UNIVERSAL_IDENTIFIER = 'b7e41d08-2a93-4f5c-8d16-0c9e3b5a7f21';

const buildInclusion = (includedPerWorkspace: number) =>
  JSON.stringify({
    prices: { [PRICE_UNIVERSAL_IDENTIFIER]: { includedPerWorkspace } },
  });

const buildBaseBillingProduct = (
  planKey: BillingPlanKey,
  includedPerWorkspace?: number,
) => ({
  stripeProductId: `prod_${planKey}`,
  metadata: {
    productKey: BillingProductKey.BASE_PRODUCT,
    planKey,
    ...(includedPerWorkspace && {
      [METADATA_KEY]: buildInclusion(includedPerWorkspace),
    }),
  },
});

const PRO_WITH_ONE_INCLUDED = {
  planKey: BillingPlanKey.PRO,
  metadata: { [METADATA_KEY]: buildInclusion(1) },
};

describe('computeSubscribedPlanApplicationBilling', () => {
  it('captures only what the plan includes for applications', () => {
    expect(
      computeSubscribedPlanApplicationBilling({
        storedPlanApplicationBilling: null,
        baseBillingProduct: buildBaseBillingProduct(BillingPlanKey.PRO, 1),
      }),
    ).toEqual(PRO_WITH_ONE_INCLUDED);
  });

  it('keeps what a customer has when their plan changes its inclusions', () => {
    expect(
      computeSubscribedPlanApplicationBilling({
        storedPlanApplicationBilling: PRO_WITH_ONE_INCLUDED,
        baseBillingProduct: buildBaseBillingProduct(BillingPlanKey.PRO, 3),
      }),
    ).toEqual(PRO_WITH_ONE_INCLUDED);
  });

  it('keeps a plan without inclusions as such', () => {
    const planApplicationBilling = {
      planKey: BillingPlanKey.PRO,
      metadata: {},
    };

    expect(
      computeSubscribedPlanApplicationBilling({
        storedPlanApplicationBilling: planApplicationBilling,
        baseBillingProduct: buildBaseBillingProduct(BillingPlanKey.PRO, 1),
      }),
    ).toEqual(planApplicationBilling);
  });

  it('takes the current inclusions of another plan', () => {
    expect(
      computeSubscribedPlanApplicationBilling({
        storedPlanApplicationBilling: PRO_WITH_ONE_INCLUDED,
        baseBillingProduct: buildBaseBillingProduct(
          BillingPlanKey.ENTERPRISE,
          3,
        ),
      }),
    ).toEqual({
      planKey: BillingPlanKey.ENTERPRISE,
      metadata: { [METADATA_KEY]: buildInclusion(3) },
    });
  });

  it('keeps what is stored when the base product is unknown', () => {
    expect(
      computeSubscribedPlanApplicationBilling({
        storedPlanApplicationBilling: PRO_WITH_ONE_INCLUDED,
        baseBillingProduct: undefined,
      }),
    ).toEqual(PRO_WITH_ONE_INCLUDED);
  });
});

describe('getPlanApplicationBillingOrThrow', () => {
  it.each([
    ['the subscribed plan', PRO_WITH_ONE_INCLUDED, BillingPlanKey.PRO, 1],
    ['another plan', PRO_WITH_ONE_INCLUDED, BillingPlanKey.ENTERPRISE, 3],
    ['a plan not captured yet', null, BillingPlanKey.PRO, 3],
  ])(
    'reads the inclusions of %s',
    (_, subscribedPlanApplicationBilling, planKey, includedPerWorkspace) => {
      expect(
        getPlanApplicationBillingOrThrow({
          subscribedPlanApplicationBilling,
          baseBillingProduct: buildBaseBillingProduct(planKey, 3),
        }).get(APPLICATION_UNIVERSAL_IDENTIFIER),
      ).toEqual({
        prices: { [PRICE_UNIVERSAL_IDENTIFIER]: { includedPerWorkspace } },
      });
    },
  );

  it('ignores a new inclusion when the customer had none', () => {
    expect(
      getPlanApplicationBillingOrThrow({
        subscribedPlanApplicationBilling: {
          planKey: BillingPlanKey.PRO,
          metadata: {},
        },
        baseBillingProduct: buildBaseBillingProduct(BillingPlanKey.PRO, 3),
      }).size,
    ).toBe(0);
  });
});
