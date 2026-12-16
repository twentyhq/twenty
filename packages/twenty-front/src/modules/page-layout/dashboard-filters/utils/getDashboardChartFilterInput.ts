import { type DashboardWidgetFilterValue } from '@/page-layout/dashboard-filters/types/DashboardWidgetFilterValue';
import { isNonEmptyArray } from 'twenty-shared/utils';

export const getDashboardChartFilterInput = ({
  widgetId,
  chartFilterValues,
}: {
  widgetId: string;
  chartFilterValues: DashboardWidgetFilterValue[];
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
