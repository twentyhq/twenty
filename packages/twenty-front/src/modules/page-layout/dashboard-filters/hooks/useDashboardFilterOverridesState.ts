import { objectMetadataItemsByIdMapSelector } from '@/object-metadata/states/objectMetadataItemsByIdMapSelector';
import { type DashboardFilterOverrides } from '@/page-layout/dashboard-filters/types/DashboardFilterOverrides';
import { getDashboardFilterOverridesFromSearchParams } from '@/page-layout/dashboard-filters/utils/getDashboardFilterOverridesFromSearchParams';
import { getDashboardFilterSearchParams } from '@/page-layout/dashboard-filters/utils/getDashboardFilterSearchParams';
import { lastDashboardFilterOverridesFamilyState } from '@/page-layout/dashboard-filters/states/lastDashboardFilterOverridesFamilyState';
import { useCurrentPageLayoutOrThrow } from '@/page-layout/hooks/useCurrentPageLayoutOrThrow';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';
import { useCallback, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

export const useDashboardFilterOverridesState = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentPageLayout } = useCurrentPageLayoutOrThrow();
  const setLastDashboardFilterOverrides = useSetAtomFamilyState(
    lastDashboardFilterOverridesFamilyState,
    currentPageLayout.id,
  );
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
      const overrides = getOverrides(dashboardFilterOverrides);

      setLastDashboardFilterOverrides(overrides);
      // oxlint-disable-next-line twenty/no-navigate-prefer-link
      navigate(
        {
          search: getDashboardFilterSearchParams({
            searchParams: new URLSearchParams(location.search),
            overrides,
          }).toString(),
          hash: location.hash,
        },
        { replace: true, state: location.state, flushSync: true },
      );
    },
    [
      dashboardFilterOverrides,
      location,
      navigate,
      setLastDashboardFilterOverrides,
    ],
  );

  return [dashboardFilterOverrides, setDashboardFilterOverrides] as const;
};
