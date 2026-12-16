import { Dropdown } from 'twenty-ui/components/navigation';

import { useGetNavigationMenuTabDisplay } from '@/navigation-menu-item/display/hooks/useGetNavigationMenuTabDisplay';
import { useGetNavigationMenuTabLabel } from '@/navigation-menu-item/display/hooks/useGetNavigationMenuTabLabel';
import { useHiddenNavigationMenuTabs } from '@/navigation-menu-item/edit/hooks/useHiddenNavigationMenuTabs';
import { useRestoreHiddenNavigationMenuItem } from '@/navigation-menu-item/edit/hooks/useRestoreHiddenNavigationMenuItem';
import { useSwitchNavigationDrawerTab } from '@/navigation/hooks/useSwitchNavigationDrawerTab';
import { SelectOptionIcon } from '@/ui/input/components/SelectOptionIcon';

export const MainNavigationDrawerRestoreTabOptions = () => {
  const getNavigationMenuTabDisplay = useGetNavigationMenuTabDisplay();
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
        <SelectOptionIcon Icon={getNavigationMenuTabDisplay(tab).Icon} />
      }
      onSelect={() => handleRestore(tab.id)}
    >
      {getNavigationMenuTabLabel(tab)}
    </Dropdown.OptionItem>
  ));
};
