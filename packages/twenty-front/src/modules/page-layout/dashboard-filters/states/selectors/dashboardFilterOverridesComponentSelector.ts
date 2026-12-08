import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { dashboardFilterOverridesFamilyState } from '@/page-layout/dashboard-filters/states/dashboardFilterOverridesFamilyState';
import { type DashboardFilterOverrides } from '@/page-layout/dashboard-filters/types/DashboardFilterOverrides';
import { getDashboardFilterOverridesKey } from '@/page-layout/dashboard-filters/utils/getDashboardFilterOverridesKey';
import { PageLayoutComponentInstanceContext } from '@/page-layout/states/contexts/PageLayoutComponentInstanceContext';
import { createAtomComponentSelector } from '@/ui/utilities/state/jotai/utils/createAtomComponentSelector';
import { isDefined } from 'twenty-shared/utils';

export const dashboardFilterOverridesComponentSelector =
  createAtomComponentSelector<DashboardFilterOverrides | undefined>({
    key: 'dashboardFilterOverridesComponentSelector',
    componentInstanceContext: PageLayoutComponentInstanceContext,
    get:
      ({ instanceId }) =>
      ({ get }) => {
        const workspaceMemberId = get(currentWorkspaceMemberState)?.id;

        if (!isDefined(workspaceMemberId)) {
          return undefined;
        }

        return get(
          dashboardFilterOverridesFamilyState,
          getDashboardFilterOverridesKey({
            workspaceMemberId,
            pageLayoutId: instanceId,
          }),
        );
      },
  });
