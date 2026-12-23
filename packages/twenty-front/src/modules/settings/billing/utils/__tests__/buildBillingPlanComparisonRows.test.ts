import { type SettingsBillingPlanComparisonApplicationRow } from '@/settings/billing/types/SettingsBillingPlanComparison';
import { buildBillingPlanComparisonRows } from '@/settings/billing/utils/buildBillingPlanComparisonRows';
import { BillingPlanKey } from '~/generated-metadata/graphql';

const APPLICATION_ROW: SettingsBillingPlanComparisonApplicationRow = {
  applicationLabel: 'LinkedIn',
  key: 'linkedin',
  plans: {},
  type: 'application',
};

const getLabels = ({
  applicationRows,
  displayedPlanKeys,
}: Parameters<typeof buildBillingPlanComparisonRows>[0]) =>
  buildBillingPlanComparisonRows({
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

const getSectionLabels = (
  params: Parameters<typeof buildBillingPlanComparisonRows>[0],
) => {
  const labels = getLabels(params);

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

  it('should keep the applications in the plan essentials without application rows', () => {
    const params = {
      applicationRows: undefined,
      displayedPlanKeys: [
        BillingPlanKey.PRO_V2,
        BillingPlanKey.ORGANIZATION_V3,
      ],
    };

    expect(getSectionLabels(params)).toEqual([]);
    expect(getLabels(params)).toEqual(
      expect.arrayContaining(['Call Recorder', 'LinkedIn messaging']),
    );
  });

  it('should list each application once with the section', () => {
    const labels = getLabels({
      applicationRows: [APPLICATION_ROW],
      displayedPlanKeys: [
        BillingPlanKey.PRO_V2,
        BillingPlanKey.ORGANIZATION_V3,
      ],
    });

    expect(labels.filter((label) => label === 'Call Recorder')).toHaveLength(1);
    expect(labels).not.toContain('LinkedIn messaging');
  });
});
