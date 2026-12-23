import { buildBillingPlanApplicationRows } from '@/settings/billing/utils/buildBillingPlanApplicationRows';
import {
  ApplicationBillingPriceCurrency,
  ApplicationBillingPriceUnit,
  BillingPlanKey,
} from '~/generated-metadata/graphql';

const buildPlanApplicationPrice = ({
  label,
  planKey,
}: {
  label: string;
  planKey: BillingPlanKey;
}) => ({
  __typename: 'BillingPlanApplicationPrice' as const,
  applicationName: 'LinkedIn',
  applicationUniversalIdentifier: 'linkedin',
  planInclusions: [
    {
      __typename: 'BillingPlanApplicationInclusion' as const,
      includedPerWorkspace: 0,
      includedPerWorkspaceMember: 0,
      isFullyIncluded: true,
      planKey,
    },
  ],
  price: {
    __typename: 'ApplicationBillingPrice' as const,
    amountCents: 700,
    currency: ApplicationBillingPriceCurrency.USD,
    freeQuantity: null,
    label,
    per: ApplicationBillingPriceUnit.CONNECTED_ACCOUNT,
    universalIdentifier: label,
  },
});

const buildRows = (
  planApplicationPrices: ReturnType<typeof buildPlanApplicationPrice>[],
) =>
  buildBillingPlanApplicationRows({
    displayedPlanKeys: [BillingPlanKey.PRO_V2, BillingPlanKey.ORGANIZATION_V3],
    formatAmount: ({ amountCents }) => `$${amountCents / 100}`,
    planApplicationPrices,
  });

describe('buildBillingPlanApplicationRows', () => {
  it('should name the row after the application and fill every displayed plan', () => {
    const [row] = buildRows([
      buildPlanApplicationPrice({
        label: 'Account',
        planKey: BillingPlanKey.ORGANIZATION_V3,
      }),
    ]);

    expect(row.applicationLabel).toBe('LinkedIn');
    expect(row.plans[BillingPlanKey.PRO_V2]?.kind).toBe('text');
    expect(row.plans[BillingPlanKey.ORGANIZATION_V3]?.kind).toBe('included');
  });

  it('should tell apart the prices of one application', () => {
    expect(
      buildRows([
        buildPlanApplicationPrice({
          label: 'Account',
          planKey: BillingPlanKey.ORGANIZATION_V3,
        }),
        buildPlanApplicationPrice({
          label: 'Archive',
          planKey: BillingPlanKey.PRO_V2,
        }),
      ]).map(({ applicationLabel }) => applicationLabel),
    ).toEqual(['LinkedIn · Account', 'LinkedIn · Archive']);
  });

  it('should leave out a price only a hidden plan includes', () => {
    expect(
      buildRows([
        buildPlanApplicationPrice({
          label: 'Account',
          planKey: BillingPlanKey.ENTERPRISE_V2,
        }),
      ]),
    ).toEqual([]);
  });
});
