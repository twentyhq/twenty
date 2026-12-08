import { dashboardFilterOverridesComponentSelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardFilterOverridesComponentSelector';
import { type DashboardDateFilter } from '@/page-layout/dashboard-filters/types/DashboardDateFilter';
import { getViewerDashboardDateFilters } from '@/page-layout/dashboard-filters/utils/getViewerDashboardDateFilters';
import { PageLayoutComponentInstanceContext } from '@/page-layout/states/contexts/PageLayoutComponentInstanceContext';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { createAtomComponentSelector } from '@/ui/utilities/state/jotai/utils/createAtomComponentSelector';
import { isDefined } from 'twenty-shared/utils';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const dashboardViewerDateFiltersComponentSelector =
  createAtomComponentSelector<DashboardDateFilter[]>({
    key: 'dashboardViewerDateFiltersComponentSelector',
    componentInstanceContext: PageLayoutComponentInstanceContext,
    get:
      (componentStateKey) =>
      ({ get }) => {
        const overrides = get(
          dashboardFilterOverridesComponentSelector,
          componentStateKey,
        );
        const filters = get(
          pageLayoutPersistedComponentState,
          componentStateKey,
        )?.filters;

        if (!isDefined(overrides) || !isDefined(filters)) {
          return [];
        }

        return getViewerDashboardDateFilters({ filters, overrides });
      },
    areEqual: isDeeplyEqual,
  });
