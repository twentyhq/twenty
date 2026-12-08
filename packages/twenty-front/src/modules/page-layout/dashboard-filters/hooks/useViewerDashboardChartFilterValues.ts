import { useIsDashboardFilteringEnabled } from '@/page-layout/dashboard-filters/hooks/useIsDashboardFilteringEnabled';
import { dashboardViewerChartFilterValuesComponentFamilySelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardViewerChartFilterValuesComponentFamilySelector';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { useAtomComponentFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilySelectorValue';

export const useViewerDashboardChartFilterValues = (widgetId: string) => {
  const isDashboardFilteringEnabled = useIsDashboardFilteringEnabled();
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();
  const viewerChartFilterValues = useAtomComponentFamilySelectorValue(
    dashboardViewerChartFilterValuesComponentFamilySelector,
    widgetId,
  );

  return isDashboardFilteringEnabled && !isPageLayoutInEditMode
    ? viewerChartFilterValues
    : [];
};
