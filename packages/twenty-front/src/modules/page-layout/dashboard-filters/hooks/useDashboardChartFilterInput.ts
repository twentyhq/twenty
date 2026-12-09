import { useDashboardChartFilterValues } from '@/page-layout/dashboard-filters/hooks/useDashboardChartFilterValues';
import { getDashboardChartFilterInput } from '@/page-layout/dashboard-filters/utils/getDashboardChartFilterInput';

export const useDashboardChartFilterInput = (widgetId: string) => {
  const chartFilterValues = useDashboardChartFilterValues(widgetId);

  return getDashboardChartFilterInput({ widgetId, chartFilterValues });
};
