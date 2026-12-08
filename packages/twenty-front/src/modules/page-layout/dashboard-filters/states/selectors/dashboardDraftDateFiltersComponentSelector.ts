import { type DashboardDateFilter } from '@/page-layout/dashboard-filters/types/DashboardDateFilter';
import { getDraftDashboardDateFilters } from '@/page-layout/dashboard-filters/utils/getDraftDashboardDateFilters';
import { PageLayoutComponentInstanceContext } from '@/page-layout/states/contexts/PageLayoutComponentInstanceContext';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { createAtomComponentSelector } from '@/ui/utilities/state/jotai/utils/createAtomComponentSelector';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const dashboardDraftDateFiltersComponentSelector =
  createAtomComponentSelector<DashboardDateFilter[]>({
    key: 'dashboardDraftDateFiltersComponentSelector',
    componentInstanceContext: PageLayoutComponentInstanceContext,
    get:
      (componentStateKey) =>
      ({ get }) =>
        getDraftDashboardDateFilters(
          get(pageLayoutDraftComponentState, componentStateKey),
        ),
    areEqual: isDeeplyEqual,
  });
