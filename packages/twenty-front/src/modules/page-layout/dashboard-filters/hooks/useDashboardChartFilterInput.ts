import { useDashboardChartFilterValues } from '@/page-layout/dashboard-filters/hooks/useDashboardChartFilterValues';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { getDashboardChartFilterInput } from '@/page-layout/dashboard-filters/utils/getDashboardChartFilterInput';

export const useDashboardChartFilterInput = (widgetId: string) => {
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();
  const chartFilterValues = useDashboardChartFilterValues(widgetId);

  // The server only resolves saved filters, so edit mode sends the draft
  // values in the chart configuration instead.
  if (isPageLayoutInEditMode) {
    return undefined;
  }

  return getDashboardChartFilterInput({ widgetId, chartFilterValues });
};
