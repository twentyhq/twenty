import { type SettingsBillingPlanComparisonApplicationRow } from '@/settings/billing/types/SettingsBillingPlanComparison';
import { buildBillingPlanComparisonRows } from '@/settings/billing/utils/buildBillingPlanComparisonRows';
import { BillingPlanKey } from '~/generated-metadata/graphql';

const APPLICATION_ROW: SettingsBillingPlanComparisonApplicationRow = {
  applicationLabel: 'LinkedIn',
  key: 'linkedin',
  plans: {},
  type: 'application',
};

const getSectionLabels = ({
  applicationRows,
  displayedPlanKeys,
}: Parameters<typeof buildBillingPlanComparisonRows>[0]) => {
  const labels = buildBillingPlanComparisonRows({
    applicationRows,
    displayedPlanKeys,
  }).map((row) => {
    switch (row.type) {
      case 'application':
        return row.applicationLabel;
      case 'category':
        return row.title.message;
      default:
        return row.featureLabel.message;
    }
  });

  return labels.slice(
    labels.indexOf('Support') + 1,
    labels.indexOf('Workspace'),
  );
};

describe('buildBillingPlanComparisonRows', () => {
  it('should list the applications after the plan essentials', () => {
    expect(
      getSectionLabels({
        applicationRows: [APPLICATION_ROW],
        displayedPlanKeys: [
          BillingPlanKey.PRO_V2,
          BillingPlanKey.ORGANIZATION_V3,
        ],
      }),
    ).toEqual(['Apps', 'Call Recorder', 'LinkedIn']);
  });

  it('should leave the section out when it has no row', () => {
    expect(
      getSectionLabels({
        applicationRows: [],
        displayedPlanKeys: [
          BillingPlanKey.PRO_V2,
          BillingPlanKey.ORGANIZATION_V2,
        ],
      }),
    ).toEqual([]);
  });
});
