import { type ReactElement } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { isNavigationCustomizationEnabledSelector } from '@/layout-customization/states/isNavigationCustomizationEnabledSelector';
import { useHomeNavigationMenuTab } from '@/navigation-menu-item/display/hooks/useHomeNavigationMenuTab';
import { NavigationMenuCustomizeSidebarMenuContent } from '@/navigation-menu-item/edit/components/NavigationMenuCustomizeSidebarMenuContent';
import { NavigationMenuResetHomeConfirmationDialog } from '@/navigation-menu-item/edit/reset-home/components/NavigationMenuResetHomeConfirmationDialog';
import { MainNavigationDrawerHomeTabEditMenuContent } from '@/navigation/components/MainNavigationDrawerHomeTabEditMenuContent';
import { MainNavigationDrawerTabMenu } from '@/navigation/components/MainNavigationDrawerTabMenu';
import { NAVIGATION_DRAWER_HOME_TAB_MENU_DROPDOWN_ID } from '@/navigation/constants/NavigationDrawerHomeTabMenuDropdownId';
import { useCanCustomizeSidebar } from '@/navigation/hooks/useCanCustomizeSidebar';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

type MainNavigationDrawerHomeTabMenuProps = {
  tabButton: ReactElement;
  isActive: boolean;
  onSelect: () => void;
};

export const MainNavigationDrawerHomeTabMenu = ({
  tabButton,
  isActive,
  onSelect,
}: MainNavigationDrawerHomeTabMenuProps) => {
  const isNavigationCustomizationEnabled = useAtomStateValue(
    isNavigationCustomizationEnabledSelector,
  );
  const { homeNavigationMenuTab } = useHomeNavigationMenuTab();
  const canCustomizeSidebar = useCanCustomizeSidebar();

  const isTabMenuAvailable =
    isNavigationCustomizationEnabled ||
    (canCustomizeSidebar && isDefined(homeNavigationMenuTab));

  if (!isTabMenuAvailable) {
    return tabButton;
  }

  return (
    <>
      <MainNavigationDrawerTabMenu
        dropdownId={NAVIGATION_DRAWER_HOME_TAB_MENU_DROPDOWN_ID}
        tabId={homeNavigationMenuTab?.id}
        tabButton={tabButton}
        isActive={isActive}
        isTabButtonTrigger={isActive && isNavigationCustomizationEnabled}
        onSelect={onSelect}
      >
        {isNavigationCustomizationEnabled ? (
          <MainNavigationDrawerHomeTabEditMenuContent />
        ) : (
          <NavigationMenuCustomizeSidebarMenuContent
            tabId={homeNavigationMenuTab?.id}
          />
        )}
      </MainNavigationDrawerTabMenu>
      <NavigationMenuResetHomeConfirmationDialog />
    </>
  );
};
