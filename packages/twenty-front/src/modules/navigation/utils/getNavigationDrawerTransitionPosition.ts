import { isDefined } from 'twenty-shared/utils';

import { NAVIGATION_DRAWER_MODE_ORDER } from '@/navigation/constants/NavigationDrawerModeOrder';
import {
  NAVIGATION_DRAWER_TABS,
  type NavigationDrawerActiveTab,
} from '@/ui/navigation/states/navigationDrawerTabs';

export const getNavigationDrawerTransitionPosition = ({
  activeNavigationDrawerTab,
  activeNavigationMenuTabId,
  navigationMenuTabIds,
}: {
  activeNavigationDrawerTab: NavigationDrawerActiveTab;
  activeNavigationMenuTabId: string | null;
  navigationMenuTabIds: string[];
}) => {
  if (activeNavigationDrawerTab !== NAVIGATION_DRAWER_TABS.NAVIGATION_MENU) {
    return (
      navigationMenuTabIds.length +
      NAVIGATION_DRAWER_MODE_ORDER.indexOf(activeNavigationDrawerTab)
    );
  }

  return isDefined(activeNavigationMenuTabId)
    ? navigationMenuTabIds.indexOf(activeNavigationMenuTabId) + 1
    : 0;
};
