import { PAGE_LAYOUT_FILTER_QUERY_PARAM_KEY } from '@/page-layout/dashboard-filters/constants/PageLayoutFilterQueryParamKey';
import { useDashboardFilterOverridesState } from '@/page-layout/dashboard-filters/hooks/useDashboardFilterOverridesState';
import { lastDashboardFilterOverridesFamilyState } from '@/page-layout/dashboard-filters/states/lastDashboardFilterOverridesFamilyState';
import { useCurrentPageLayoutOrThrow } from '@/page-layout/hooks/useCurrentPageLayoutOrThrow';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

export const DashboardFilterOverridesRestoreEffect = () => {
  const location = useLocation();
  const { currentPageLayout } = useCurrentPageLayoutOrThrow();
  const [dashboardFilterOverrides, setDashboardFilterOverrides] =
    useDashboardFilterOverridesState();
  const [lastDashboardFilterOverrides, setLastDashboardFilterOverrides] =
    useAtomFamilyState(
      lastDashboardFilterOverridesFamilyState,
      currentPageLayout.id,
    );

  const hasDashboardFilterSearchParams = [
    ...new URLSearchParams(location.search).keys(),
  ].some((key) => key.startsWith(`${PAGE_LAYOUT_FILTER_QUERY_PARAM_KEY}[`));

  useEffect(() => {
    if (hasDashboardFilterSearchParams) {
      setLastDashboardFilterOverrides(dashboardFilterOverrides);

      return;
    }

    if (Object.values(lastDashboardFilterOverrides).some(isDefined)) {
      setDashboardFilterOverrides(() => lastDashboardFilterOverrides);
    }
  }, [
    dashboardFilterOverrides,
    hasDashboardFilterSearchParams,
    setDashboardFilterOverrides,
    setLastDashboardFilterOverrides,
    lastDashboardFilterOverrides,
  ]);

  return null;
};
