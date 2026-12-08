import { type DashboardChartFilterValue } from '@/page-layout/dashboard-filters/types/DashboardChartFilterValue';
import { isNonEmptyArray } from 'twenty-shared/utils';

export const getDashboardChartFilterInput = ({
  widgetId,
  chartFilterValues,
}: {
  widgetId: string;
  chartFilterValues: Pick<
    DashboardChartFilterValue,
    'pageLayoutFilterId' | 'operand' | 'value'
  >[];
}) => {
  if (!isNonEmptyArray(chartFilterValues)) {
    return undefined;
  }

  return {
    widgetId,
    pageFilterValues: chartFilterValues.map(
      ({ pageLayoutFilterId, operand, value }) => ({
        pageLayoutFilterId,
        operand,
        value,
      }),
    ),
  };
};
