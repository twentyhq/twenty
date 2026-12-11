import { getDashboardChartFilterInput } from '@/page-layout/dashboard-filters/utils/getDashboardChartFilterInput';
import { ViewFilterOperand } from '~/generated-metadata/graphql';

describe('getDashboardChartFilterInput', () => {
  it('should send the filter values without their bound field', () => {
    expect(
      getDashboardChartFilterInput({
        widgetId: 'bar-chart',
        chartFilterValues: [
          {
            pageLayoutFilterId: 'reporting-period',
            fieldMetadataId: 'close-date',
            operand: ViewFilterOperand.IS_TODAY,
            value: '',
          },
        ],
      }),
    ).toEqual({
      widgetId: 'bar-chart',
      pageFilterValues: [
        {
          pageLayoutFilterId: 'reporting-period',
          operand: ViewFilterOperand.IS_TODAY,
          value: '',
        },
      ],
    });
  });

  it('should send nothing when the chart has no filter values', () => {
    expect(
      getDashboardChartFilterInput({
        widgetId: 'bar-chart',
        chartFilterValues: [],
      }),
    ).toBeUndefined();
  });
});
