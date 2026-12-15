import { isDefined } from 'twenty-shared/utils';

import { type NamedNavigationMenuItem } from '@/navigation-menu-item/common/types/NamedNavigationMenuItem';
import {
  NAVIGATION_DRAWER_TABS,
  type NavigationDrawerActiveTab,
} from '@/ui/navigation/states/navigationDrawerTabs';

export const getActiveNavigationMenuTab = ({
  tabs,
  currentNavigationMenuTabId,
  activeNavigationDrawerTab,
  isHomeNavigationMenuTabHidden,
}: {
  tabs: NamedNavigationMenuItem[];
  currentNavigationMenuTabId: string | null;
  activeNavigationDrawerTab: NavigationDrawerActiveTab;
  isHomeNavigationMenuTabHidden: boolean;
}): NamedNavigationMenuItem | null => {
  if (activeNavigationDrawerTab !== NAVIGATION_DRAWER_TABS.NAVIGATION_MENU) {
    return null;
  }

  const currentTab = tabs.find((tab) => tab.id === currentNavigationMenuTabId);

  if (isDefined(currentTab)) {
    return currentTab;
  }

  return isHomeNavigationMenuTabHidden ? (tabs[0] ?? null) : null;
};
