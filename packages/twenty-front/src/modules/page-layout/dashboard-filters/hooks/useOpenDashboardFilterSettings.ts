import { dashboardFilterEditingIdComponentState } from '@/page-layout/dashboard-filters/states/dashboardFilterEditingIdComponentState';
import { useNavigatePageLayoutSidePanel } from '@/side-panel/pages/page-layout/hooks/useNavigatePageLayoutSidePanel';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { SidePanelPages } from 'twenty-shared/types';

export const useOpenDashboardFilterSettings = () => {
  const setDashboardFilterEditingId = useSetAtomComponentState(
    dashboardFilterEditingIdComponentState,
  );
  const { navigatePageLayoutSidePanel } = useNavigatePageLayoutSidePanel();

  const openDashboardFilterSettings = ({
    filterId,
    label,
  }: {
    filterId: string;
    label: string;
  }) => {
    setDashboardFilterEditingId(filterId);
    navigatePageLayoutSidePanel({
      sidePanelPage: SidePanelPages.DashboardFilterSettings,
      pageTitle: label,
      resetNavigationStack: true,
    });
  };

  return { openDashboardFilterSettings };
};
