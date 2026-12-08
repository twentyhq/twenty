import { useViewerDashboardChartFilterValues } from '@/page-layout/dashboard-filters/hooks/useViewerDashboardChartFilterValues';
import { isNonEmptyArray } from 'twenty-shared/utils';

export const useDashboardChartFilterInput = (widgetId: string) => {
  const viewerChartFilterValues = useViewerDashboardChartFilterValues(widgetId);

  if (!isNonEmptyArray(viewerChartFilterValues)) {
    return undefined;
  }

  return {
    widgetId,
    pageFilterValues: viewerChartFilterValues.map(
      ({ pageLayoutFilterId, operand, value }) => ({
        pageLayoutFilterId,
        operand,
        value,
      }),
    ),
  };
};
