import { Dropdown } from 'twenty-ui/components/navigation';
import { useIcons } from 'twenty-ui/icon/provider';

import { NAVIGATION_MENU_TAB_ICON_DEFAULT } from '@/navigation-menu-item/common/constants/NavigationMenuTabIconDefault';
import { useGetNavigationMenuTabLabel } from '@/navigation-menu-item/display/hooks/useGetNavigationMenuTabLabel';
import { useHiddenNavigationMenuTabs } from '@/navigation-menu-item/edit/hooks/useHiddenNavigationMenuTabs';
import { useRestoreHiddenNavigationMenuItem } from '@/navigation-menu-item/edit/hooks/useRestoreHiddenNavigationMenuItem';
import { useSwitchNavigationDrawerTab } from '@/navigation/hooks/useSwitchNavigationDrawerTab';
import { SelectOptionIcon } from '@/ui/input/components/SelectOptionIcon';

export const MainNavigationDrawerRestoreTabOptions = () => {
  const { getIcon } = useIcons();
  const getNavigationMenuTabLabel = useGetNavigationMenuTabLabel();
  const hiddenTabs = useHiddenNavigationMenuTabs();
  const { restoreHiddenNavigationMenuItem } =
    useRestoreHiddenNavigationMenuItem();
  const { switchToNavigationMenuTab } = useSwitchNavigationDrawerTab();

  const handleRestore = (tabId: string) => {
    restoreHiddenNavigationMenuItem({
      navigationMenuItemId: tabId,
      fallbackParentId: null,
    });
    switchToNavigationMenuTab(tabId);
  };

  return hiddenTabs.map((tab) => (
    <Dropdown.OptionItem
      key={tab.id}
      startIcon={
        <SelectOptionIcon
          Icon={getIcon(tab.icon ?? NAVIGATION_MENU_TAB_ICON_DEFAULT)}
        />
      }
      onSelect={() => handleRestore(tab.id)}
    >
      {getNavigationMenuTabLabel(tab)}
    </Dropdown.OptionItem>
  ));
};
