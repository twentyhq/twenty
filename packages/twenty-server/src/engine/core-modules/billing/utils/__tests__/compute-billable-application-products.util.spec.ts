/* @license Enterprise */

import { type PlanApplicationPrice } from 'src/engine/core-modules/billing/types/plan-application-billing.type';
import { computeBillableApplicationProducts } from 'src/engine/core-modules/billing/utils/compute-billable-application-products.util';

const APPLICATION_UNIVERSAL_IDENTIFIER = '5d1c7e90-3a4b-4f62-8e19-c0b7a2d4f683';
const OTHER_APPLICATION_UNIVERSAL_IDENTIFIER =
  '9a3e5b17-0c8d-4e21-b6f4-71d2c9e0a385';
const PRICE_UNIVERSAL_IDENTIFIER = 'b7e41d08-2a93-4f5c-8d16-0c9e3b5a7f21';
const OTHER_PRICE_UNIVERSAL_IDENTIFIER = '3f0c9a52-6b1e-4d7a-9c35-8e2f1a4b7d60';

const buildTargetApplicationProduct = (quantity: number) => ({
  applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
  applicationPriceUniversalIdentifier: PRICE_UNIVERSAL_IDENTIFIER,
  quantity,
});

const computeBilledQuantity = ({
  quantity,
  connectedAccountCountsPerMember,
  workspaceMemberCount,
  planApplicationPrice,
  applicationUniversalIdentifier = APPLICATION_UNIVERSAL_IDENTIFIER,
  priceUniversalIdentifier = PRICE_UNIVERSAL_IDENTIFIER,
}: {
  quantity: number;
  connectedAccountCountsPerMember?: number[];
  workspaceMemberCount: number;
  planApplicationPrice?: PlanApplicationPrice;
  applicationUniversalIdentifier?: string;
  priceUniversalIdentifier?: string;
}) =>
  computeBillableApplicationProducts({
    targetApplicationProducts: [
      {
        ...buildTargetApplicationProduct(quantity),
        connectedAccountCountsPerMember,
      },
    ],
    workspaceMemberCount,
    planApplicationBillingByApplicationUniversalIdentifier: new Map(
      planApplicationPrice
        ? [
            [
              applicationUniversalIdentifier,
              { prices: { [priceUniversalIdentifier]: planApplicationPrice } },
            ],
          ]
        : [],
    ),
  }).map(({ quantity }) => quantity);

describe('computeBillableApplicationProducts', () => {
  it('bills every unit when the plan includes nothing', () => {
    expect(
      computeBilledQuantity({ quantity: 3, workspaceMemberCount: 5 }),
    ).toEqual([3]);
  });

  it.each([
    { quantity: 3, workspaceMemberCount: 5 },
    { quantity: 5, workspaceMemberCount: 5 },
  ])(
    'bills nothing for $quantity units covered by $workspaceMemberCount members',
    ({ quantity, workspaceMemberCount }) => {
      expect(
        computeBilledQuantity({
          quantity,
          workspaceMemberCount,
          planApplicationPrice: { includedPerWorkspaceMember: 1 },
        }),
      ).toEqual([]);
    },
  );

  it('bills only the units above what the members include', () => {
    expect(
      computeBilledQuantity({
        quantity: 7,
        workspaceMemberCount: 3,
        planApplicationPrice: { includedPerWorkspaceMember: 2 },
      }),
    ).toEqual([1]);
  });

  it('bills only the units above what the workspace includes', () => {
    expect(
      computeBilledQuantity({
        quantity: 7,
        workspaceMemberCount: 3,
        planApplicationPrice: { includedPerWorkspace: 5 },
      }),
    ).toEqual([2]);
  });

  it('adds the quantity included per member to the one included per workspace', () => {
    expect(
      computeBilledQuantity({
        quantity: 7,
        workspaceMemberCount: 3,
        planApplicationPrice: {
          includedPerWorkspaceMember: 1,
          includedPerWorkspace: 2,
        },
      }),
    ).toEqual([2]);
  });

  it.each([
    { connectedAccountCountsPerMember: [2], billedQuantity: [1] },
    { connectedAccountCountsPerMember: [1, 1], billedQuantity: [] },
    { connectedAccountCountsPerMember: [3, 1], billedQuantity: [2] },
  ])(
    'does not share the accounts included for a member with the others: $connectedAccountCountsPerMember',
    ({ connectedAccountCountsPerMember, billedQuantity }) => {
      expect(
        computeBilledQuantity({
          quantity: connectedAccountCountsPerMember.reduce(
            (total, count) => total + count,
            0,
          ),
          connectedAccountCountsPerMember,
          workspaceMemberCount: 5,
          planApplicationPrice: { includedPerWorkspaceMember: 1 },
        }),
      ).toEqual(billedQuantity);
    },
  );

  it('bills nothing for a fully included price, whatever the quantity', () => {
    expect(
      computeBilledQuantity({
        quantity: 700,
        workspaceMemberCount: 1,
        planApplicationPrice: { isFullyIncluded: true },
      }),
    ).toEqual([]);
  });

  it.each([
    {
      case: 'another price of the application',
      priceUniversalIdentifier: OTHER_PRICE_UNIVERSAL_IDENTIFIER,
    },
    {
      case: 'the same price under another application',
      applicationUniversalIdentifier: OTHER_APPLICATION_UNIVERSAL_IDENTIFIER,
    },
  ])(
    'leaves the price untouched when the plan includes $case',
    ({ applicationUniversalIdentifier, priceUniversalIdentifier }) => {
      expect(
        computeBilledQuantity({
          quantity: 3,
          workspaceMemberCount: 5,
          planApplicationPrice: { isFullyIncluded: true },
          applicationUniversalIdentifier,
          priceUniversalIdentifier,
        }),
      ).toEqual([3]);
    },
  );
});
