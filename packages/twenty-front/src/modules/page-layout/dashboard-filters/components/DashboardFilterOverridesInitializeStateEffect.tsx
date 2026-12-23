import { useDashboardFilterOverridesState } from '@/page-layout/dashboard-filters/hooks/useDashboardFilterOverridesState';
import { lastDashboardFilterOverridesFamilyState } from '@/page-layout/dashboard-filters/states/lastDashboardFilterOverridesFamilyState';
import { getDashboardFilterOverridesToRestore } from '@/page-layout/dashboard-filters/utils/getDashboardFilterOverridesToRestore';
import { getDashboardFilterSearchParams } from '@/page-layout/dashboard-filters/utils/getDashboardFilterSearchParams';
import { isPageLayoutFilterSearchParamKey } from '@/page-layout/dashboard-filters/utils/isPageLayoutFilterSearchParamKey';
import { useCurrentPageLayoutOrThrow } from '@/page-layout/hooks/useCurrentPageLayoutOrThrow';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

export const DashboardFilterOverridesInitializeStateEffect = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentPageLayout } = useCurrentPageLayoutOrThrow();
  const pageLayoutPersisted = useAtomComponentStateValue(
    pageLayoutPersistedComponentState,
  );
  const [dashboardFilterOverrides] = useDashboardFilterOverridesState();
  const [lastDashboardFilterOverrides, setLastDashboardFilterOverrides] =
    useAtomFamilyState(
      lastDashboardFilterOverridesFamilyState,
      currentPageLayout.id,
    );
  const [hasInitializedOverrides, setHasInitializedOverrides] = useState(false);
  const filters = pageLayoutPersisted?.filters;

  useEffect(() => {
    if (hasInitializedOverrides) {
      return;
    }

    setHasInitializedOverrides(true);

    const searchParams = new URLSearchParams(location.search);

    if ([...searchParams.keys()].some(isPageLayoutFilterSearchParamKey)) {
      setLastDashboardFilterOverrides(dashboardFilterOverrides);

      return;
    }

    const overridesToRestore = getDashboardFilterOverridesToRestore({
      lastDashboardFilterOverrides,
      filters: filters ?? [],
    });

    if (Object.values(overridesToRestore).some(isDefined)) {
      // oxlint-disable-next-line twenty/no-navigate-prefer-link
      navigate(
        {
          search: getDashboardFilterSearchParams({
            searchParams,
            overrides: overridesToRestore,
          }).toString(),
          hash: location.hash,
        },
        { replace: true, state: location.state },
      );
    }
  }, [
    dashboardFilterOverrides,
    filters,
    hasInitializedOverrides,
    lastDashboardFilterOverrides,
    location,
    navigate,
    setLastDashboardFilterOverrides,
  ]);

  return null;
};
