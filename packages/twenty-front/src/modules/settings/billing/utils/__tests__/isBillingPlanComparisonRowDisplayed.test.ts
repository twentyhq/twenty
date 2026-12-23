import { msg } from '@lingui/core/macro';

import { type SettingsBillingPlanComparisonFeatureRow } from '@/settings/billing/types/SettingsBillingPlanComparison';
import { isBillingPlanComparisonRowDisplayed } from '@/settings/billing/utils/isBillingPlanComparisonRowDisplayed';
import { BillingPlanKey } from '~/generated-metadata/graphql';

const buildRow = (
  displayedWithPlanKeys?: BillingPlanKey[],
): SettingsBillingPlanComparisonFeatureRow => ({
  displayedWithPlanKeys,
  featureLabel: msg`Index management`,
  plans: {
    [BillingPlanKey.ENTERPRISE]: { kind: 'included' },
    [BillingPlanKey.ENTERPRISE_V2]: { kind: 'included' },
    [BillingPlanKey.ORGANIZATION_V2]: { kind: 'included' },
    [BillingPlanKey.ORGANIZATION_V3]: { kind: 'excluded' },
    [BillingPlanKey.PRO]: { kind: 'included' },
    [BillingPlanKey.PRO_V2]: { kind: 'excluded' },
  },
  type: 'feature',
});

describe('isBillingPlanComparisonRowDisplayed', () => {
  it('should display a row that is not tied to any plan', () => {
    expect(
      isBillingPlanComparisonRowDisplayed({
        displayedPlanKeys: [BillingPlanKey.PRO_V2],
        row: buildRow(),
      }),
    ).toBe(true);
  });

  it('should display a row when one of its plans is displayed', () => {
    expect(
      isBillingPlanComparisonRowDisplayed({
        displayedPlanKeys: [
          BillingPlanKey.PRO_V2,
          BillingPlanKey.ORGANIZATION_V3,
        ],
        row: buildRow([
          BillingPlanKey.ORGANIZATION_V3,
          BillingPlanKey.ENTERPRISE_V2,
        ]),
      }),
    ).toBe(true);
  });

  it('should hide a row when none of its plans is displayed', () => {
    expect(
      isBillingPlanComparisonRowDisplayed({
        displayedPlanKeys: [
          BillingPlanKey.PRO_V2,
          BillingPlanKey.ORGANIZATION_V2,
        ],
        row: buildRow([
          BillingPlanKey.ORGANIZATION_V3,
          BillingPlanKey.ENTERPRISE_V2,
        ]),
      }),
    ).toBe(false);
  });
});
