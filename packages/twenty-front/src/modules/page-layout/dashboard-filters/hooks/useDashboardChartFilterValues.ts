import { useIsDashboardFilteringEnabled } from '@/page-layout/dashboard-filters/hooks/useIsDashboardFilteringEnabled';
import { dashboardChartFilterValuesComponentFamilySelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardChartFilterValuesComponentFamilySelector';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { useAtomComponentFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilySelectorValue';

export const useDashboardChartFilterValues = (widgetId: string) => {
  const isDashboardFilteringEnabled = useIsDashboardFilteringEnabled();
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();
  const chartFilterValues = useAtomComponentFamilySelectorValue(
    dashboardChartFilterValuesComponentFamilySelector,
    widgetId,
  );

  return isDashboardFilteringEnabled && !isPageLayoutInEditMode
    ? chartFilterValues
    : [];
};
