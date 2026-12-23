/* @license Enterprise */

import { type ApplicationBillingPrice } from 'twenty-shared/application';

import { SubscriptionInterval } from 'src/engine/core-modules/billing/enums/billing-subscription-interval.enum';
import { applyApplicationPricePlanTerms } from 'src/engine/core-modules/billing/utils/apply-application-price-plan-terms.util';

const PER_MEMBER: ApplicationBillingPrice = {
  universalIdentifier: 'b7e41d08-2a93-4f5c-8d16-0c9e3b5a7f21',
  label: 'Per member',
  type: 'RECURRING',
  billingPeriod: 'MONTHLY',
  amountCents: 700,
  per: 'WORKSPACE_MEMBER',
  freeQuantity: 2,
  planOverrides: {
    PRO: { amountCents: 500, freeQuantity: 5 },
    ORGANIZATION: { amountCents: 0 },
  },
};

const applyPlanTerms = ({
  planKey,
  unitCount = 6,
  price = PER_MEMBER,
}: {
  planKey: string | undefined;
  unitCount?: number;
  price?: ApplicationBillingPrice;
}) =>
  applyApplicationPricePlanTerms({
    targetApplicationProducts: [
      {
        applicationUniversalIdentifier: '5d1c7e90-3a4b-4f62-8e19-c0b7a2d4f683',
        applicationPriceUniversalIdentifier: price.universalIdentifier,
        applicationName: 'Acme enrichment',
        price,
        unitCount,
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
      },
    ],
    planKey,
  }).map(({ price: { amountCents }, quantity }) => ({ amountCents, quantity }));

describe('applyApplicationPricePlanTerms', () => {
  it('bills the amount and free units set for the plan', () => {
    expect(applyPlanTerms({ planKey: 'PRO' })).toEqual([
      { amountCents: 500, quantity: 1 },
    ]);
  });

  it.each([
    ['a plan the price has no terms for', 'ENTERPRISE'],
    ['a workspace without a known plan', undefined],
  ])('bills the terms shared by every plan on %s', (_, planKey) => {
    expect(applyPlanTerms({ planKey })).toEqual([
      { amountCents: 700, quantity: 4 },
    ]);
  });

  it('bills nothing on a plan whose amount is 0', () => {
    expect(applyPlanTerms({ planKey: 'ORGANIZATION' })).toEqual([]);
  });

  it('bills nothing while the free units of the plan cover every unit', () => {
    expect(applyPlanTerms({ planKey: 'PRO', unitCount: 5 })).toEqual([]);
  });

  it('bills a price without terms per plan the same on every plan', () => {
    const { planOverrides: _planOverrides, ...price } = PER_MEMBER;

    expect(applyPlanTerms({ planKey: 'PRO', price })).toEqual([
      { amountCents: 700, quantity: 4 },
    ]);
  });
});
