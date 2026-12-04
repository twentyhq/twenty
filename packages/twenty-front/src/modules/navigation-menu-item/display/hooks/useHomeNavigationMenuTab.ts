import { useLingui } from '@lingui/react/macro';
import { useIcons } from 'twenty-ui/icon/provider';

import { getNavigationMenuTabLabel } from '@/navigation-menu-item/common/utils/getNavigationMenuTabLabel';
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

  return {
    homeNavigationMenuTab,
    homeNavigationMenuTabLabel: getNavigationMenuTabLabel({
      name: homeNavigationMenuTab?.name,
      fallbackLabel: t`Home`,
    }),
    HomeNavigationMenuTabIcon: getIcon(
      homeNavigationMenuTab?.icon,
      HOME_NAVIGATION_MENU_TAB_DEFAULT_ICON_KEY,
    ),
  };
};
