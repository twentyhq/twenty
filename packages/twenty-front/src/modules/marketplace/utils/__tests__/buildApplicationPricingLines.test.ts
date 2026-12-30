import { buildApplicationPricingLines } from '@/marketplace/utils/buildApplicationPricingLines';
import {
  ApplicationBillingPriceCurrency,
  ApplicationBillingPriceUnit,
} from '~/generated-metadata/graphql';

const PRICE_ID = 'b7e41d08-2a93-4f5c-8d16-0c9e3b5a7f21';

const buildLines = ({
  per = ApplicationBillingPriceUnit.CONNECTED_ACCOUNT,
  freeQuantity = null,
  inclusion,
  billsCredits = false,
}: {
  per?: ApplicationBillingPriceUnit | null;
  freeQuantity?: number | null;
  inclusion?: {
    isFullyIncluded?: boolean;
    includedPerWorkspaceMember?: number;
    includedPerWorkspace?: number;
  };
  billsCredits?: boolean;
} = {}) =>
  buildApplicationPricingLines({
    billsCredits,
    billingPrices: [
      {
        universalIdentifier: PRICE_ID,
        amountCents: 700,
        currency: ApplicationBillingPriceCurrency.USD,
        per,
        freeQuantity,
      },
    ],
    planPriceInclusions: inclusion
      ? [
          {
            priceUniversalIdentifier: PRICE_ID,
            isFullyIncluded: false,
            ...inclusion,
          },
        ]
      : [],
    formatAmount: ({ amountCents }) => `$${(amountCents / 100).toFixed(2)}`,
  });

describe('buildApplicationPricingLines', () => {
  it.each([
    [
      ApplicationBillingPriceUnit.CONNECTED_ACCOUNT,
      '$7.00 / month per account',
    ],
    [ApplicationBillingPriceUnit.WORKSPACE_MEMBER, '$7.00 / month per member'],
    [null, '$7.00 / month'],
  ])('shows the current price per %s', (per, expected) => {
    expect(buildLines({ per })).toEqual([{ label: expected }]);
  });

  it('tells how many units are free', () => {
    expect(buildLines({ freeQuantity: 2 })).toEqual([
      { label: '$7.00 / month per account, first 2 free' },
    ]);
  });

  it('tells when the plan covers the price', () => {
    expect(buildLines({ inclusion: { isFullyIncluded: true } })).toEqual([
      { label: '$7.00 / month per account, included in your plan' },
    ]);
  });

  it('tells what the plan includes per member and per workspace', () => {
    expect(
      buildLines({
        inclusion: { includedPerWorkspaceMember: 1, includedPerWorkspace: 3 },
      }),
    ).toEqual([
      { label: '$7.00 / month per account' },
      {
        label: 'Your plan includes 1 free account per member',
        isPlanInclusion: true,
      },
      {
        label: 'Your plan includes 3 free accounts for the workspace',
        isPlanInclusion: true,
      },
    ]);
  });

  it('tells how many members the plan includes', () => {
    expect(
      buildLines({
        per: ApplicationBillingPriceUnit.WORKSPACE_MEMBER,
        inclusion: { includedPerWorkspace: 5 },
      }),
    ).toEqual([
      { label: '$7.00 / month per member' },
      { label: 'Your plan includes 5 free members', isPlanInclusion: true },
    ]);
  });

  it('mentions credits next to a price', () => {
    expect(buildLines({ billsCredits: true })).toEqual([
      { label: '$7.00 / month per account' },
      { label: 'Also uses credits from your workspace' },
    ]);
  });

  it('leaves an app that only bills credits to its own description', () => {
    expect(
      buildApplicationPricingLines({
        billsCredits: true,
        billingPrices: [],
        planPriceInclusions: [],
        formatAmount: () => '',
      }),
    ).toEqual([]);
  });
});
