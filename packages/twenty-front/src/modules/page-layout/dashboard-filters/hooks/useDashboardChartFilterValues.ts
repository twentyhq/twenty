import { useIsDashboardFilteringEnabled } from '@/page-layout/dashboard-filters/hooks/useIsDashboardFilteringEnabled';
import { dashboardChartFilterValuesComponentFamilySelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardChartFilterValuesComponentFamilySelector';
import { dashboardDraftChartFilterValuesComponentFamilySelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardDraftChartFilterValuesComponentFamilySelector';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { useAtomComponentFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilySelectorValue';

export const useDashboardChartFilterValues = (widgetId: string) => {
  const isDashboardFilteringEnabled = useIsDashboardFilteringEnabled();
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();
  const chartFilterValues = useAtomComponentFamilySelectorValue(
    dashboardChartFilterValuesComponentFamilySelector,
    widgetId,
  );
  const draftChartFilterValues = useAtomComponentFamilySelectorValue(
    dashboardDraftChartFilterValuesComponentFamilySelector,
    widgetId,
  );

  if (!isDashboardFilteringEnabled) {
    return [];
  }

  return isPageLayoutInEditMode ? draftChartFilterValues : chartFilterValues;
};
