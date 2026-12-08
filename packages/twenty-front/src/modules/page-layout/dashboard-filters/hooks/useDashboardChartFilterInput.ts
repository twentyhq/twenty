import { useViewerDashboardChartFilterValues } from '@/page-layout/dashboard-filters/hooks/useViewerDashboardChartFilterValues';
import { getDashboardChartFilterInput } from '@/page-layout/dashboard-filters/utils/getDashboardChartFilterInput';

export const useDashboardChartFilterInput = (widgetId: string) => {
  const viewerChartFilterValues = useViewerDashboardChartFilterValues(widgetId);

  return getDashboardChartFilterInput({
    widgetId,
    chartFilterValues: viewerChartFilterValues,
  });
};
