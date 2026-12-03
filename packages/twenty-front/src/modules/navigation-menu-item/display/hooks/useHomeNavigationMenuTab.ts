import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { IconHome } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';

import { isHomeNavigationMenuTab } from '@/navigation-menu-item/common/utils/isHomeNavigationMenuTab';
import { useNavigationMenuItemsData } from '@/navigation-menu-item/display/hooks/useNavigationMenuItemsData';

const HOME_NAVIGATION_MENU_TAB_DEFAULT_ICON_KEY = 'IconHome';

export const useHomeNavigationMenuTab = () => {
  const { t } = useLingui();
  const { getIcon } = useIcons();
  const { workspaceNavigationMenuItems } = useNavigationMenuItemsData();
  const homeNavigationMenuTab = workspaceNavigationMenuItems.find(
    isHomeNavigationMenuTab,
  );
  const iconKey = homeNavigationMenuTab?.icon;

  return {
    homeNavigationMenuTab,
    homeNavigationMenuTabLabel: isNonEmptyString(homeNavigationMenuTab?.name)
      ? homeNavigationMenuTab.name
      : t`Home`,
    HomeNavigationMenuTabIcon:
      isNonEmptyString(iconKey) &&
      iconKey !== HOME_NAVIGATION_MENU_TAB_DEFAULT_ICON_KEY
        ? getIcon(iconKey)
        : IconHome,
  };
};
