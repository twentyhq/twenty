import { type ReactElement } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { useHomeNavigationMenuTab } from '@/navigation-menu-item/display/hooks/useHomeNavigationMenuTab';
import { NavigationMenuCustomizeSidebarMenuContent } from '@/navigation-menu-item/edit/components/NavigationMenuCustomizeSidebarMenuContent';
import { NavigationMenuResetHomeConfirmationDialog } from '@/navigation-menu-item/edit/reset-home/components/NavigationMenuResetHomeConfirmationDialog';
import { MainNavigationDrawerHomeTabEditMenuContent } from '@/navigation/components/MainNavigationDrawerHomeTabEditMenuContent';
import { MainNavigationDrawerTabMenu } from '@/navigation/components/MainNavigationDrawerTabMenu';
import { NAVIGATION_DRAWER_HOME_TAB_MENU_DROPDOWN_ID } from '@/navigation/constants/NavigationDrawerHomeTabMenuDropdownId';
import { useCanCustomizeSidebar } from '@/navigation/hooks/useCanCustomizeSidebar';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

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
  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );
  const isCustomizableSidebarEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_CUSTOMIZABLE_SIDEBAR_ENABLED,
  );
  const { homeNavigationMenuTab } = useHomeNavigationMenuTab();
  const canCustomizeSidebar = useCanCustomizeSidebar();

  const isTabMenuAvailable =
    isCustomizableSidebarEnabled &&
    (isLayoutCustomizationModeEnabled ||
      (canCustomizeSidebar && isDefined(homeNavigationMenuTab)));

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
        isTabButtonTrigger={isActive && isLayoutCustomizationModeEnabled}
        onSelect={onSelect}
      >
        {isLayoutCustomizationModeEnabled ? (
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
