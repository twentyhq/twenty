/* @license Enterprise */

import { type ApplicationBillingPrice } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { BillingUsageType } from 'src/engine/core-modules/billing/enums/billing-usage-type.enum';
import { type PlanApplicationPrice } from 'src/engine/core-modules/billing/types/plan-application-billing.type';
import { buildBillingApplicationInclusions } from 'src/engine/core-modules/billing/utils/build-billing-application-inclusions.util';

const APPLICATION_UNIVERSAL_IDENTIFIER = '5d1c7e90-3a4b-4f62-8e19-c0b7a2d4f683';
const PRICE: ApplicationBillingPrice = {
  universalIdentifier: 'b7e41d08-2a93-4f5c-8d16-0c9e3b5a7f21',
  label: 'Per connected account',
  type: 'RECURRING',
  billingPeriod: 'MONTHLY',
  amountCents: 1000,
  per: 'CONNECTED_ACCOUNT',
};

const buildInclusions = ({
  price = PRICE,
  connectedAccountCount = 0,
  connectedAccountCountsPerMember = [connectedAccountCount],
  planApplicationPrice,
  billedQuantity,
}: {
  price?: ApplicationBillingPrice;
  connectedAccountCount?: number;
  connectedAccountCountsPerMember?: number[];
  planApplicationPrice?: PlanApplicationPrice;
  billedQuantity?: number;
}) =>
  buildBillingApplicationInclusions({
    declaredPrices: [
      {
        applicationId: 'application-id',
        applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
        applicationName: 'WhatsApp',
        price,
      },
    ],
    workspaceMemberCount: 3,
    connectedAccountCounts: connectedAccountCountsPerMember.map(
      (count, index) => ({
        applicationId: 'application-id',
        userWorkspaceId: `user-workspace-${index}`,
        connectedAccountCount: count,
      }),
    ),
    planApplicationBillingByApplicationUniversalIdentifier: new Map(
      isDefined(planApplicationPrice)
        ? [
            [
              APPLICATION_UNIVERSAL_IDENTIFIER,
              { prices: { [price.universalIdentifier]: planApplicationPrice } },
            ],
          ]
        : [],
    ),
    billingSubscriptionItems: !isDefined(billedQuantity)
      ? []
      : [
          {
            id: 'item-id',
            quantity: billedQuantity,
            billingProduct: {
              metadata: {
                productKey: BillingProductKey.APPLICATION,
                priceUsageBased: BillingUsageType.LICENSED,
                applicationUniversalIdentifier:
                  APPLICATION_UNIVERSAL_IDENTIFIER,
                applicationPriceUniversalIdentifier: price.universalIdentifier,
              },
            },
          },
        ],
  }).map(
    ({ billingSubscriptionItemId, freeQuantity, includedInPlanQuantity }) => ({
      billingSubscriptionItemId,
      freeQuantity,
      includedInPlanQuantity,
    }),
  );

describe('buildBillingApplicationInclusions', () => {
  it('counts the units the plan covers next to the billed ones', () => {
    expect(
      buildInclusions({
        connectedAccountCountsPerMember: [3, 1, 1],
        planApplicationPrice: { includedPerWorkspaceMember: 1 },
        billedQuantity: 2,
      }),
    ).toEqual([
      {
        billingSubscriptionItemId: 'item-id',
        freeQuantity: 0,
        includedInPlanQuantity: 3,
      },
    ]);
  });

  it('does not lend the unused inclusion of a member to another one', () => {
    const planApplicationPrice = { includedPerWorkspaceMember: 1 };

    expect(
      buildInclusions({
        connectedAccountCountsPerMember: [2],
        planApplicationPrice,
        billedQuantity: 1,
      }),
    ).toEqual([
      {
        billingSubscriptionItemId: 'item-id',
        freeQuantity: 0,
        includedInPlanQuantity: 1,
      },
    ]);
    expect(
      buildInclusions({
        connectedAccountCountsPerMember: [2],
        planApplicationPrice,
      }),
    ).toEqual([]);
  });

  it('lists a fully included price that has no subscription item', () => {
    expect(
      buildInclusions({
        connectedAccountCount: 4,
        planApplicationPrice: { isFullyIncluded: true },
      }),
    ).toEqual([
      {
        billingSubscriptionItemId: null,
        freeQuantity: 0,
        includedInPlanQuantity: 4,
      },
    ]);
  });

  it('separates the free units of the app from those of the plan', () => {
    expect(
      buildInclusions({
        price: { ...PRICE, freeQuantity: 1 },
        connectedAccountCount: 4,
        planApplicationPrice: { includedPerWorkspace: 2 },
        billedQuantity: 1,
      }),
    ).toEqual([
      {
        billingSubscriptionItemId: 'item-id',
        freeQuantity: 1,
        includedInPlanQuantity: 2,
      },
    ]);
  });

  it('does not show units as included while they are still billed', () => {
    expect(
      buildInclusions({
        connectedAccountCount: 5,
        planApplicationPrice: { isFullyIncluded: true },
        billedQuantity: 5,
      }),
    ).toEqual([]);
  });

  it('does not show units as free while they are still billed', () => {
    const price = { ...PRICE, freeQuantity: 3 };

    expect(
      buildInclusions({ price, connectedAccountCount: 2, billedQuantity: 2 }),
    ).toEqual([]);
    expect(
      buildInclusions({ price, connectedAccountCount: 4, billedQuantity: 2 }),
    ).toEqual([
      {
        billingSubscriptionItemId: 'item-id',
        freeQuantity: 2,
        includedInPlanQuantity: 0,
      },
    ]);
  });

  it('does not show a unit awaiting its charge as included', () => {
    expect(buildInclusions({ connectedAccountCount: 1 })).toEqual([]);
    expect(
      buildInclusions({ connectedAccountCount: 3, billedQuantity: 2 }),
    ).toEqual([]);
  });

  it.each([{ isFullyIncluded: true }, { includedPerWorkspace: 1 }])(
    'lists an app the plan includes before any account is connected: %j',
    (planApplicationPrice) => {
      expect(
        buildInclusions({ connectedAccountCount: 0, planApplicationPrice }),
      ).toEqual([
        {
          billingSubscriptionItemId: null,
          freeQuantity: 0,
          includedInPlanQuantity: 0,
        },
      ]);
    },
  );

  it('skips an unused app that is still billed or that the plan does not include', () => {
    expect(buildInclusions({ connectedAccountCount: 0 })).toEqual([]);
    expect(
      buildInclusions({
        connectedAccountCount: 0,
        planApplicationPrice: { isFullyIncluded: true },
        billedQuantity: 1,
      }),
    ).toEqual([]);
  });
});
