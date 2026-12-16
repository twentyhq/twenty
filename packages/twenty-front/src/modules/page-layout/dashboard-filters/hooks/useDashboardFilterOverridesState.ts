import { getDashboardFilterOverridesFromSearchParams } from '@/page-layout/dashboard-filters/utils/getDashboardFilterOverridesFromSearchParams';
import { getDashboardFilterSearchParams } from '@/page-layout/dashboard-filters/utils/getDashboardFilterSearchParams';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { type PageLayoutFilterDefaultValue } from '~/generated-metadata/graphql';

type DashboardFilterOverrides = Partial<
  Record<string, PageLayoutFilterDefaultValue>
>;

export const useDashboardFilterOverridesState = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const pageLayoutPersisted = useAtomComponentStateValue(
    pageLayoutPersistedComponentState,
  );
  const filters = pageLayoutPersisted?.filters;

  const dashboardFilterOverrides = useMemo(
    () =>
      getDashboardFilterOverridesFromSearchParams({
        searchParams: new URLSearchParams(location.search),
        filters: filters ?? [],
      }),
    [location.search, filters],
  );

  // oxlint-disable-next-line twenty/no-navigate-prefer-link
  const setDashboardFilterOverrides = (
    getOverrides: (
      overrides: DashboardFilterOverrides,
    ) => DashboardFilterOverrides,
  ) => {
    navigate(
      {
        search: getDashboardFilterSearchParams({
          searchParams: new URLSearchParams(location.search),
          overrides: getOverrides(dashboardFilterOverrides),
        }).toString(),
        hash: location.hash,
      },
      { replace: true, state: location.state },
    );
  };

  return [dashboardFilterOverrides, setDashboardFilterOverrides] as const;
};
