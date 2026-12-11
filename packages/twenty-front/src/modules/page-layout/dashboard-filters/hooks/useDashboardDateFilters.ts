import { dashboardDraftDateFiltersComponentSelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardDraftDateFiltersComponentSelector';
import { dashboardViewerFiltersComponentSelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardViewerFiltersComponentSelector';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';

export const useDashboardDateFilters = () => {
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();

  return useAtomComponentSelectorValue(
    isPageLayoutInEditMode
      ? dashboardDraftDateFiltersComponentSelector
      : dashboardViewerFiltersComponentSelector,
  );
};
