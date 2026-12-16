import { objectMetadataItemsByIdMapSelector } from '@/object-metadata/states/objectMetadataItemsByIdMapSelector';
import { type DashboardFilterOverrides } from '@/page-layout/dashboard-filters/types/DashboardFilterOverrides';
import { getDashboardFilterOverridesFromSearchParams } from '@/page-layout/dashboard-filters/utils/getDashboardFilterOverridesFromSearchParams';
import { getDashboardFilterSearchParams } from '@/page-layout/dashboard-filters/utils/getDashboardFilterSearchParams';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useCallback, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

export const useDashboardFilterOverridesState = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const pageLayoutPersisted = useAtomComponentStateValue(
    pageLayoutPersistedComponentState,
  );
  const filters = pageLayoutPersisted?.filters;
  const objectMetadataItemsByIdMap = useAtomStateValue(
    objectMetadataItemsByIdMapSelector,
  );

  const dashboardFilterOverrides = useMemo(
    () =>
      getDashboardFilterOverridesFromSearchParams({
        searchParams: new URLSearchParams(location.search),
        filters: filters ?? [],
        objectMetadataItemsById: objectMetadataItemsByIdMap,
      }),
    [location.search, filters, objectMetadataItemsByIdMap],
  );

  const setDashboardFilterOverrides = useCallback(
    (
      getOverrides: (
        overrides: DashboardFilterOverrides,
      ) => DashboardFilterOverrides,
    ) => {
      // oxlint-disable-next-line twenty/no-navigate-prefer-link
      navigate(
        {
          search: getDashboardFilterSearchParams({
            searchParams: new URLSearchParams(location.search),
            overrides: getOverrides(dashboardFilterOverrides),
          }).toString(),
          hash: location.hash,
        },
        { replace: true, state: location.state, flushSync: true },
      );
    },
    [dashboardFilterOverrides, location, navigate],
  );

  return [dashboardFilterOverrides, setDashboardFilterOverrides] as const;
};
