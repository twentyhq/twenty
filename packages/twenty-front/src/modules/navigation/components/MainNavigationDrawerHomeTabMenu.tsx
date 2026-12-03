import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type MouseEvent, type ReactElement, useRef } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';

import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { navigationMenuItemIdToRenameState } from '@/navigation-menu-item/common/states/navigationMenuItemIdToRenameState';
import { useHomeNavigationMenuTab } from '@/navigation-menu-item/display/hooks/useHomeNavigationMenuTab';
import { NavigationMenuCustomizeSidebarMenuContent } from '@/navigation-menu-item/edit/components/NavigationMenuCustomizeSidebarMenuContent';
import { MainNavigationDrawerHomeTabEditMenuContent } from '@/navigation/components/MainNavigationDrawerHomeTabEditMenuContent';
import { NavigationMenuResetHomeConfirmationDialog } from '@/navigation-menu-item/edit/components/NavigationMenuResetHomeConfirmationDialog';
import { NavigationMenuItemDropdownOpenEffect } from '@/navigation-menu-item/edit/effect-components/NavigationMenuItemDropdownOpenEffect';
import { useCanCustomizeSidebar } from '@/navigation/hooks/useCanCustomizeSidebar';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { useOpenDropdown } from '@/ui/layout/dropdown/hooks/useOpenDropdown';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const HOME_TAB_MENU_DROPDOWN_ID = 'navigation-menu-home-tab-menu';

const StyledAnchor = styled.span`
  display: flex;
  min-width: 0;
`;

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
  const { t } = useLingui();
  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );
  const { openDropdown } = useOpenDropdown();
  const { closeDropdown } = useCloseDropdown();
  const { homeNavigationMenuTab } = useHomeNavigationMenuTab();
  const canCustomizeSidebar = useCanCustomizeSidebar();
  const [navigationMenuItemIdToRename, setNavigationMenuItemIdToRename] =
    useAtomState(navigationMenuItemIdToRenameState);
  const anchorRef = useRef<HTMLSpanElement>(null);

  const isCustomizeTabMenuAvailable =
    canCustomizeSidebar && isDefined(homeNavigationMenuTab);

  if (!isLayoutCustomizationModeEnabled && !isCustomizeTabMenuAvailable) {
    return tabButton;
  }

  const handleContextMenu = (event: MouseEvent<HTMLSpanElement>) => {
    event.preventDefault();

    if (isLayoutCustomizationModeEnabled && !isActive) {
      onSelect();
    }

    openDropdown({
      dropdownComponentInstanceIdFromProps: HOME_TAB_MENU_DROPDOWN_ID,
    });
  };

  const handleTabMenuRequested = () => {
    setNavigationMenuItemIdToRename(null);

    if (!isActive) {
      onSelect();
    }
  };

  const isTabMenuRequested =
    isDefined(homeNavigationMenuTab) &&
    navigationMenuItemIdToRename === homeNavigationMenuTab.id;

  return (
    <>
      <DropdownRoot dropdownId={HOME_TAB_MENU_DROPDOWN_ID} type="menu">
        {isTabMenuRequested && (
          <NavigationMenuItemDropdownOpenEffect
            dropdownId={HOME_TAB_MENU_DROPDOWN_ID}
            onOpen={handleTabMenuRequested}
          />
        )}
        <StyledAnchor ref={anchorRef} onContextMenu={handleContextMenu}>
          {isActive && isLayoutCustomizationModeEnabled ? (
            <Dropdown.Trigger render={tabButton} />
          ) : (
            tabButton
          )}
        </StyledAnchor>
        <DropdownContent
          anchor={anchorRef}
          side="bottom"
          align="start"
          width={GenericDropdownContentWidth.Large}
          aria-label={t`Tab actions`}
        >
          {isLayoutCustomizationModeEnabled ? (
            <MainNavigationDrawerHomeTabEditMenuContent
              onNameSubmit={() => closeDropdown(HOME_TAB_MENU_DROPDOWN_ID)}
            />
          ) : (
            <NavigationMenuCustomizeSidebarMenuContent
              tabId={homeNavigationMenuTab?.id}
            />
          )}
        </DropdownContent>
      </DropdownRoot>
      <NavigationMenuResetHomeConfirmationDialog />
    </>
  );
};
