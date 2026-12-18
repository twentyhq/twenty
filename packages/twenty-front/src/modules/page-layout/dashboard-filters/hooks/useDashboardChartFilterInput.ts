import { useDashboardWidgetFilterValues } from '@/page-layout/dashboard-filters/hooks/useDashboardWidgetFilterValues';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { getDashboardChartFilterInput } from '@/page-layout/dashboard-filters/utils/getDashboardChartFilterInput';

export const useDashboardChartFilterInput = (widgetId: string) => {
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();
  const chartFilterValues = useDashboardWidgetFilterValues(widgetId);

  // The server only resolves saved filters, so edit mode sends draft values in the configuration.
  if (isPageLayoutInEditMode) {
    return undefined;
  }

  return getDashboardChartFilterInput({ widgetId, chartFilterValues });
};
