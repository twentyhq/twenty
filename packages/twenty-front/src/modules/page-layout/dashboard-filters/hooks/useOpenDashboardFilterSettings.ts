import { dashboardFilterEditingIdComponentState } from '@/page-layout/dashboard-filters/states/dashboardFilterEditingIdComponentState';
import { useNavigatePageLayoutSidePanel } from '@/side-panel/pages/page-layout/hooks/useNavigatePageLayoutSidePanel';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { SidePanelPages } from 'twenty-shared/types';
import { type IconComponent } from 'twenty-ui/icon';

export const useOpenDashboardFilterSettings = () => {
  const setDashboardFilterEditingId = useSetAtomComponentState(
    dashboardFilterEditingIdComponentState,
  );
  const { navigatePageLayoutSidePanel } = useNavigatePageLayoutSidePanel();

  const openDashboardFilterSettings = ({
    filterId,
    label,
    Icon,
  }: {
    filterId: string;
    label: string;
    Icon: IconComponent;
  }) => {
    setDashboardFilterEditingId(filterId);
    navigatePageLayoutSidePanel({
      sidePanelPage: SidePanelPages.DashboardFilterSettings,
      pageTitle: label,
      pageIcon: Icon,
      resetNavigationStack: true,
    });
  };

  return { openDashboardFilterSettings };
};
