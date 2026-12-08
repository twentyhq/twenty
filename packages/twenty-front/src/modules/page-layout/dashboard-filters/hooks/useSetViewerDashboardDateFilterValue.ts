import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { dashboardFilterOverridesFamilyState } from '@/page-layout/dashboard-filters/states/dashboardFilterOverridesFamilyState';
import { type DashboardDateFilterValue } from '@/page-layout/dashboard-filters/types/DashboardDateFilterValue';
import { getDashboardFilterOverridesKey } from '@/page-layout/dashboard-filters/utils/getDashboardFilterOverridesKey';
import { getDashboardFilterOverridesWithValue } from '@/page-layout/dashboard-filters/utils/getDashboardFilterOverridesWithValue';
import { PageLayoutComponentInstanceContext } from '@/page-layout/states/contexts/PageLayoutComponentInstanceContext';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';

export const useSetViewerDashboardDateFilterValue = () => {
  const pageLayoutId = useAvailableComponentInstanceIdOrThrow(
    PageLayoutComponentInstanceContext,
  );
  const pageLayoutPersistedState = useAtomComponentStateCallbackState(
    pageLayoutPersistedComponentState,
  );
  const store = useStore();

  const setViewerDashboardDateFilterValue = ({
    filterId,
    value,
  }: {
    filterId: string;
    value: DashboardDateFilterValue | null;
  }) => {
    const workspaceMemberId = store.get(currentWorkspaceMemberState.atom)?.id;

    if (!isDefined(workspaceMemberId)) {
      return;
    }

    const defaultValue =
      store
        .get(pageLayoutPersistedState)
        ?.filters?.find(({ id }) => id === filterId)?.defaultValue ?? null;

    store.set(
      dashboardFilterOverridesFamilyState.atomFamily(
        getDashboardFilterOverridesKey({ workspaceMemberId, pageLayoutId }),
      ),
      (overrides) =>
        getDashboardFilterOverridesWithValue({
          overrides,
          filterId,
          value,
          defaultValue,
        }),
    );
  };

  return { setViewerDashboardDateFilterValue };
};
