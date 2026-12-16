import { getDashboardChartConfiguration } from '@/page-layout/dashboard-filters/utils/getDashboardChartConfiguration';
import { ViewFilterOperand } from '~/generated-metadata/graphql';

const CHART_RECORD_FILTER = {
  fieldMetadataId: 'stage',
  operand: ViewFilterOperand.IS,
  value: '["WON"]',
};

const DASHBOARD_RECORD_FILTER = {
  fieldMetadataId: 'close-date',
  operand: ViewFilterOperand.IS_IN_PAST,
  value: '',
};

describe('getDashboardChartConfiguration', () => {
  it('should set the time zone and keep the chart filter when there are no dashboard filters', () => {
    const configuration = {
      timezone: 'Europe/Paris',
      filter: { recordFilters: [CHART_RECORD_FILTER] },
    };

    expect(
      getDashboardChartConfiguration({
        configuration,
        timezone: 'Asia/Kolkata',
        dashboardRecordFilters: [],
      }),
    ).toEqual({
      timezone: 'Asia/Kolkata',
      filter: { recordFilters: [CHART_RECORD_FILTER] },
    });
  });

  it('should add the dashboard filters after the chart filters', () => {
    const recordFilterGroups = [{ id: 'group', logicalOperator: 'AND' }];

    expect(
      getDashboardChartConfiguration({
        configuration: {
          filter: {
            recordFilters: [CHART_RECORD_FILTER],
            recordFilterGroups,
          },
        },
        timezone: 'Asia/Kolkata',
        dashboardRecordFilters: [DASHBOARD_RECORD_FILTER],
      }),
    ).toEqual({
      timezone: 'Asia/Kolkata',
      filter: {
        recordFilters: [CHART_RECORD_FILTER, DASHBOARD_RECORD_FILTER],
        recordFilterGroups,
      },
    });
  });
});
