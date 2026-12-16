import { useIsDashboardFilteringEnabled } from '@/page-layout/dashboard-filters/hooks/useIsDashboardFilteringEnabled';
import { dashboardWidgetFilterValuesComponentFamilySelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardWidgetFilterValuesComponentFamilySelector';
import { dashboardDraftWidgetFilterValuesComponentFamilySelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardDraftWidgetFilterValuesComponentFamilySelector';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { useAtomComponentFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilySelectorValue';

export const useDashboardWidgetFilterValues = (widgetId: string) => {
  const isDashboardFilteringEnabled = useIsDashboardFilteringEnabled();
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();
  const widgetFilterValues = useAtomComponentFamilySelectorValue(
    dashboardWidgetFilterValuesComponentFamilySelector,
    widgetId,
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
