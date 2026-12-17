import { useDashboardViewerFilters } from '@/page-layout/dashboard-filters/hooks/useDashboardViewerFilters';
import { useIsDashboardFilteringEnabled } from '@/page-layout/dashboard-filters/hooks/useIsDashboardFilteringEnabled';
import { dashboardDraftWidgetFilterValuesComponentFamilySelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardDraftWidgetFilterValuesComponentFamilySelector';
import { getDashboardWidgetFilterValues } from '@/page-layout/dashboard-filters/utils/getDashboardWidgetFilterValues';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { useAtomComponentFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilySelectorValue';

export const useDashboardWidgetFilterValues = (widgetId: string) => {
  const isDashboardFilteringEnabled = useIsDashboardFilteringEnabled();
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();
  const viewerFilters = useDashboardViewerFilters();
  const draftWidgetFilterValues = useAtomComponentFamilySelectorValue(
    dashboardDraftWidgetFilterValuesComponentFamilySelector,
    widgetId,
  );

  if (!isDashboardFilteringEnabled) {
    return [];
  }

  return isPageLayoutInEditMode
    ? draftWidgetFilterValues
    : getDashboardWidgetFilterValues({ filters: viewerFilters, widgetId });
};
