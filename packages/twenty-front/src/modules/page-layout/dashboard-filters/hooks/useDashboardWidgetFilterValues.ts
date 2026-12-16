import { useDashboardViewerFilters } from '@/page-layout/dashboard-filters/hooks/useDashboardViewerFilters';
import { useIsDashboardFilteringEnabled } from '@/page-layout/dashboard-filters/hooks/useIsDashboardFilteringEnabled';
import { dashboardDraftWidgetFilterValuesComponentFamilySelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardDraftWidgetFilterValuesComponentFamilySelector';
import { getDashboardWidgetFilterValues } from '@/page-layout/dashboard-filters/utils/getDashboardWidgetFilterValues';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { useAtomComponentFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilySelectorValue';
import { useMemo } from 'react';

export const useDashboardWidgetFilterValues = (widgetId: string) => {
  const isDashboardFilteringEnabled = useIsDashboardFilteringEnabled();
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();
  const viewerFilters = useDashboardViewerFilters();
  const widgetFilterValues = useMemo(
    () => getDashboardWidgetFilterValues({ filters: viewerFilters, widgetId }),
    [viewerFilters, widgetId],
  );
  const draftWidgetFilterValues = useAtomComponentFamilySelectorValue(
    dashboardDraftWidgetFilterValuesComponentFamilySelector,
    widgetId,
  );

  if (!isDashboardFilteringEnabled) {
    return [];
  }

  return isPageLayoutInEditMode ? draftWidgetFilterValues : widgetFilterValues;
};
