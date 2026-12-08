import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { dashboardFilterOverridesFamilyState } from '@/page-layout/dashboard-filters/states/dashboardFilterOverridesFamilyState';
import { getDashboardFilterOverridesKey } from '@/page-layout/dashboard-filters/utils/getDashboardFilterOverridesKey';
import { PageLayoutComponentInstanceContext } from '@/page-layout/states/contexts/PageLayoutComponentInstanceContext';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';
import { useStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';

export const useResetViewerDashboardDateFilterValues = () => {
  const pageLayoutId = useAvailableComponentInstanceIdOrThrow(
    PageLayoutComponentInstanceContext,
  );
  const store = useStore();

  const resetViewerDashboardDateFilterValues = () => {
    const workspaceMemberId = store.get(currentWorkspaceMemberState.atom)?.id;

    if (!isDefined(workspaceMemberId)) {
      return;
    }

    store.set(
      dashboardFilterOverridesFamilyState.atomFamily(
        getDashboardFilterOverridesKey({ workspaceMemberId, pageLayoutId }),
      ),
      {},
    );
  };

  return { resetViewerDashboardDateFilterValues };
};
