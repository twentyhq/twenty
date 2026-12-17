import { useDashboardFilterOverridesState } from '@/page-layout/dashboard-filters/hooks/useDashboardFilterOverridesState';
import { applyDashboardFilterOverrides } from '@/page-layout/dashboard-filters/utils/applyDashboardFilterOverrides';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useMemo } from 'react';

export const useDashboardViewerFilters = () => {
  const pageLayoutPersisted = useAtomComponentStateValue(
    pageLayoutPersistedComponentState,
  );
  const [dashboardFilterOverrides] = useDashboardFilterOverridesState();

  return useMemo(
    () =>
      applyDashboardFilterOverrides({
        filters: pageLayoutPersisted?.filters ?? [],
        overrides: dashboardFilterOverrides,
      }),
    [pageLayoutPersisted?.filters, dashboardFilterOverrides],
  );
};
