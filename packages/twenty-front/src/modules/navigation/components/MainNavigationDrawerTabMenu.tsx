import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import {
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  useRef,
} from 'react';
import { Dropdown } from 'twenty-ui/components/navigation';

import { isNavigationCustomizationEnabledSelector } from '@/layout-customization/states/isNavigationCustomizationEnabledSelector';
import { navigationMenuItemIdToRenameState } from '@/navigation-menu-item/common/states/navigationMenuItemIdToRenameState';
import { NavigationMenuItemDropdownOpenEffect } from '@/navigation-menu-item/edit/effect-components/NavigationMenuItemDropdownOpenEffect';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useOpenDropdown } from '@/ui/layout/dropdown/hooks/useOpenDropdown';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const StyledAnchor = styled.span`
  display: flex;
  min-width: 0;
`;

type MainNavigationDrawerTabMenuProps = {
  dropdownId: string;
  tabId: string | undefined;
  tabButton: ReactElement;
  isActive: boolean;
  isTabButtonTrigger: boolean;
  onSelect: () => void;
  onOpenChange?: (isOpen: boolean) => void;
  children: ReactNode;
};

export const MainNavigationDrawerTabMenu = ({
  dropdownId,
  tabId,
  tabButton,
  isActive,
  isTabButtonTrigger,
  onSelect,
  onOpenChange,
  children,
}: MainNavigationDrawerTabMenuProps) => {
  const { t } = useLingui();
  const isNavigationCustomizationEnabled = useAtomStateValue(
    isNavigationCustomizationEnabledSelector,
  );
  const [navigationMenuItemIdToRename, setNavigationMenuItemIdToRename] =
    useAtomState(navigationMenuItemIdToRenameState);
  const { openDropdown } = useOpenDropdown();
  const anchorRef = useRef<HTMLSpanElement>(null);

  const handleContextMenu = (event: MouseEvent<HTMLSpanElement>) => {
    event.preventDefault();

    if (isNavigationCustomizationEnabled && !isActive) {
      onSelect();
    }

    openDropdown({ dropdownComponentInstanceIdFromProps: dropdownId });
  };

  const handleTabMenuRequested = () => {
    setNavigationMenuItemIdToRename(null);

    if (!isActive) {
      onSelect();
    }
  };

  return (
    <DropdownRoot
      dropdownId={dropdownId}
      type="menu"
      onOpenChange={onOpenChange}
    >
      {navigationMenuItemIdToRename === tabId && (
        <NavigationMenuItemDropdownOpenEffect
          dropdownId={dropdownId}
          onOpen={handleTabMenuRequested}
        />
      )}
      <StyledAnchor ref={anchorRef} onContextMenu={handleContextMenu}>
        {isTabButtonTrigger ? (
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
        {children}
      </DropdownContent>
    </DropdownRoot>
  );
};
