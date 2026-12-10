import { dashboardDateFilterEditingIdComponentState } from '@/page-layout/dashboard-filters/states/dashboardDateFilterEditingIdComponentState';
import { useNavigatePageLayoutSidePanel } from '@/side-panel/pages/page-layout/hooks/useNavigatePageLayoutSidePanel';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { SidePanelPages } from 'twenty-shared/types';

export const useOpenDashboardDateFilterSettings = () => {
  const setDashboardDateFilterEditingId = useSetAtomComponentState(
    dashboardDateFilterEditingIdComponentState,
  );
  const { navigatePageLayoutSidePanel } = useNavigatePageLayoutSidePanel();

  const openDashboardDateFilterSettings = ({
    filterId,
    label,
  }: {
    filterId: string;
    label: string;
  }) => {
    setDashboardDateFilterEditingId(filterId);
    navigatePageLayoutSidePanel({
      sidePanelPage: SidePanelPages.DashboardDateFilterSettings,
      pageTitle: label,
      resetNavigationStack: true,
    });
  };

  return { openDashboardDateFilterSettings };
};
