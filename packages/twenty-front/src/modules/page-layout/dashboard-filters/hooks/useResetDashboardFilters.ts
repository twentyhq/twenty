import { isDefined } from 'twenty-shared/utils';

import { useDashboardFilterOverridesState } from '@/page-layout/dashboard-filters/hooks/useDashboardFilterOverridesState';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';

export const useResetDashboardFilters = (filterIds: string[]) => {
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();
  const [dashboardFilterOverrides, setDashboardFilterOverrides] =
    useDashboardFilterOverridesState();

  const resettableFilterCount = isPageLayoutInEditMode
    ? 0
    : filterIds.filter((filterId) =>
        isDefined(dashboardFilterOverrides[filterId]),
      ).length;

  const resetDashboardFilters = () =>
    setDashboardFilterOverrides((overrides) =>
      Object.fromEntries(
        Object.entries(overrides).filter(
          ([filterId]) => !filterIds.includes(filterId),
        ),
      ),
    );

  return { resettableFilterCount, resetDashboardFilters };
};
