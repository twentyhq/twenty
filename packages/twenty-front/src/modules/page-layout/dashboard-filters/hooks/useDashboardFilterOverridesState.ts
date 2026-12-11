import { dashboardFilterOverridesFamilyState } from '@/page-layout/dashboard-filters/states/dashboardFilterOverridesFamilyState';
import { useCurrentPageLayoutOrThrow } from '@/page-layout/hooks/useCurrentPageLayoutOrThrow';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';

export const useDashboardFilterOverridesState = () => {
  const { currentPageLayout } = useCurrentPageLayoutOrThrow();

  return useAtomFamilyState(
    dashboardFilterOverridesFamilyState,
    currentPageLayout.id,
  );
};
