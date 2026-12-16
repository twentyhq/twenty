import { useLingui } from '@lingui/react/macro';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';
import { type IconComponent, IconSettings } from 'twenty-ui/icon';

import { useHomeNavigationMenuTab } from '@/navigation-menu-item/display/hooks/useHomeNavigationMenuTab';
import {
  type NavigationDrawerActiveTab,
  NAVIGATION_DRAWER_TABS,
} from '@/ui/navigation/states/navigationDrawerTabs';
import { useIsWorkspaceActivationStatusEqualsTo } from '@/workspace/hooks/useIsWorkspaceActivationStatusEqualsTo';

export type NavigationDrawerTabOption = {
  Icon: IconComponent;
  label: string;
  tab: NavigationDrawerActiveTab;
};

export const useNavigationDrawerTabs = (): NavigationDrawerTabOption[] => {
  const { t } = useLingui();

  const isWorkspaceSuspended = useIsWorkspaceActivationStatusEqualsTo(
    WorkspaceActivationStatus.SUSPENDED,
  );
  const { homeNavigationMenuTabLabel, HomeNavigationMenuTabIcon } =
    useHomeNavigationMenuTab();

  // The route guard holds a suspended workspace on billing settings, so other tabs would bounce back.
  if (isWorkspaceSuspended) {
    return [];
  }

  return [
    {
      tab: NAVIGATION_DRAWER_TABS.NAVIGATION_MENU,
      Icon: HomeNavigationMenuTabIcon,
      label: homeNavigationMenuTabLabel,
    },
    {
      tab: NAVIGATION_DRAWER_TABS.SETTINGS,
      Icon: IconSettings,
      label: t`Settings`,
    },
  ];
};
