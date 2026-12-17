import { useDashboardViewerFilters } from '@/page-layout/dashboard-filters/hooks/useDashboardViewerFilters';
import { dashboardDraftFiltersComponentSelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardDraftFiltersComponentSelector';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';

export const useDashboardFilters = () => {
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();
  const draftFilters = useAtomComponentSelectorValue(
    dashboardDraftFiltersComponentSelector,
  );
  const viewerFilters = useDashboardViewerFilters();

  return isPageLayoutInEditMode ? draftFilters : viewerFilters;
};
