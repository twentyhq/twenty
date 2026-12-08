import { getDashboardChartConfiguration } from '@/page-layout/dashboard-filters/utils/getDashboardChartConfiguration';
import { ViewFilterOperand } from '~/generated-metadata/graphql';

const chartRecordFilter = {
  fieldMetadataId: 'stage',
  operand: ViewFilterOperand.IS,
  value: 'WON',
};
const dashboardRecordFilter = {
  fieldMetadataId: 'close-date',
  operand: ViewFilterOperand.IS_IN_FUTURE,
  value: '',
};

describe('getDashboardChartConfiguration', () => {
  it('should use the viewer time zone and keep the chart filter when no dashboard filter applies', () => {
    const filter = { recordFilters: [chartRecordFilter] };

    expect(
      getDashboardChartConfiguration({
        configuration: { filter, timezone: 'Europe/Paris' },
        timeZone: 'Asia/Kolkata',
        dashboardRecordFilters: [],
      }),
    ).toEqual({ filter, timezone: 'Asia/Kolkata' });
  });

  it('should add the dashboard filters after the chart filters', () => {
    expect(
      getDashboardChartConfiguration({
        configuration: {
          filter: { recordFilters: [chartRecordFilter] },
          timezone: null,
        },
        timeZone: 'Asia/Kolkata',
        dashboardRecordFilters: [dashboardRecordFilter],
      }),
    ).toEqual({
      filter: { recordFilters: [chartRecordFilter, dashboardRecordFilter] },
      timezone: 'Asia/Kolkata',
    });
  });

  it('should filter a chart that has no filter of its own', () => {
    expect(
      getDashboardChartConfiguration({
        configuration: { filter: null },
        timeZone: 'Asia/Kolkata',
        dashboardRecordFilters: [dashboardRecordFilter],
      }),
    ).toEqual({
      filter: { recordFilters: [dashboardRecordFilter] },
      timezone: 'Asia/Kolkata',
    });
  });
});
