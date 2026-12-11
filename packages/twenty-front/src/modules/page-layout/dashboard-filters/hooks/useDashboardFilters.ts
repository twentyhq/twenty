import { dashboardDraftFiltersComponentSelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardDraftFiltersComponentSelector';
import { dashboardViewerFiltersComponentSelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardViewerFiltersComponentSelector';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';

export const useDashboardFilters = () => {
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();

  return useAtomComponentSelectorValue(
    isPageLayoutInEditMode
      ? dashboardDraftFiltersComponentSelector
      : dashboardViewerFiltersComponentSelector,
  );
};
