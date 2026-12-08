import { useIsSettingsDrawer } from '@/navigation/hooks/useIsSettingsDrawer';
import {
  type NavigationDrawerActiveTab,
  NAVIGATION_DRAWER_TABS,
} from '@/ui/navigation/states/navigationDrawerTabs';

export const useActiveNavigationDrawerTab = (): NavigationDrawerActiveTab => {
  const isSettingsDrawer = useIsSettingsDrawer();

  return isSettingsDrawer
    ? NAVIGATION_DRAWER_TABS.SETTINGS
    : NAVIGATION_DRAWER_TABS.NAVIGATION_MENU;
};
