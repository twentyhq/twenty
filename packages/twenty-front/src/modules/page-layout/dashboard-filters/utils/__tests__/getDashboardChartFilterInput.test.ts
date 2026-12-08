import { getDashboardChartFilterInput } from '@/page-layout/dashboard-filters/utils/getDashboardChartFilterInput';
import { getDashboardChartFilterValues } from '@/page-layout/dashboard-filters/utils/getDashboardChartFilterValues';
import { ViewFilterOperand } from '~/generated-metadata/graphql';

const IS_TODAY = { operand: ViewFilterOperand.IS_TODAY, value: '' };

const getChartFilterInput = (widgetId: string) =>
  getDashboardChartFilterInput({
    widgetId,
    chartFilterValues: getDashboardChartFilterValues({
      widgetId,
      dateFilters: [
        {
          id: 'reporting-period',
          bindings: [
            { pageLayoutWidgetId: 'bar-chart', fieldMetadataId: 'close-date' },
          ],
          value: IS_TODAY,
        },
        {
          id: 'no-value',
          bindings: [
            { pageLayoutWidgetId: 'bar-chart', fieldMetadataId: 'created-at' },
          ],
          value: null,
        },
        {
          id: 'other-chart',
          bindings: [
            { pageLayoutWidgetId: 'line-chart', fieldMetadataId: 'close-date' },
          ],
          value: IS_TODAY,
        },
      ],
    }),
  });

describe('getDashboardChartFilterInput', () => {
  it('should send the values of the filters bound to the chart', () => {
    expect(getChartFilterInput('bar-chart')).toEqual({
      widgetId: 'bar-chart',
      pageFilterValues: [
        {
          pageLayoutFilterId: 'reporting-period',
          ...IS_TODAY,
        },
      ],
    });
  });

  it('should send nothing when no filter with a value is bound to the chart', () => {
    expect(getChartFilterInput('pie-chart')).toBeUndefined();
  });
});
