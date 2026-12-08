import { getDashboardChartFilterValues } from '@/page-layout/dashboard-filters/utils/getDashboardChartFilterValues';
import { ViewFilterOperand } from '~/generated-metadata/graphql';

const reportingPeriod = {
  id: 'reporting-period',
  bindings: [
    { pageLayoutWidgetId: 'pipeline-chart', fieldMetadataId: 'close-date' },
    { pageLayoutWidgetId: 'team-chart', fieldMetadataId: 'created-at' },
  ],
  value: { operand: ViewFilterOperand.IS, value: '2026-12-04' },
};

describe('getDashboardChartFilterValues', () => {
  it('should give each connected chart the filter value on its own date field', () => {
    expect(
      getDashboardChartFilterValues({
        dateFilters: [reportingPeriod],
        widgetId: 'team-chart',
      }),
    ).toEqual([
      {
        pageLayoutFilterId: 'reporting-period',
        fieldMetadataId: 'created-at',
        operand: ViewFilterOperand.IS,
        value: '2026-12-04',
      },
    ]);
  });

  it('should skip filters that are not connected to the chart', () => {
    expect(
      getDashboardChartFilterValues({
        dateFilters: [reportingPeriod],
        widgetId: 'unconnected-chart',
      }),
    ).toEqual([]);
  });

  it('should skip filters without a value', () => {
    expect(
      getDashboardChartFilterValues({
        dateFilters: [{ ...reportingPeriod, value: null }],
        widgetId: 'pipeline-chart',
      }),
    ).toEqual([]);
  });
});
