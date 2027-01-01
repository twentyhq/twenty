import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type MouseEvent, type ReactNode, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { type PositionType } from '@/command-menu-item/types/PositionType';
import { createVirtualElementFromPosition } from '@/command-menu-item/utils/createVirtualElementFromPosition';
import { isNavigationCustomizationEnabledSelector } from '@/layout-customization/states/isNavigationCustomizationEnabledSelector';
import { MainNavigationDrawerContextMenuContent } from '@/navigation/components/MainNavigationDrawerContextMenuContent';
import { MAIN_NAVIGATION_DRAWER_CONTEXT_MENU_DROPDOWN_ID } from '@/navigation/constants/MainNavigationDrawerContextMenuDropdownId';
import { useCanCustomizeSidebar } from '@/navigation/hooks/useCanCustomizeSidebar';
import { useIsSettingsDrawer } from '@/navigation/hooks/useIsSettingsDrawer';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useOpenDropdown } from '@/ui/layout/dropdown/hooks/useOpenDropdown';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const StyledContextMenuArea = styled.div`
  display: contents;
`;

type MainNavigationDrawerContextMenuProps = {
  children: ReactNode;
};

export const MainNavigationDrawerContextMenu = ({
  children,
}: MainNavigationDrawerContextMenuProps) => {
  const { t } = useLingui();
  const isSettingsDrawer = useIsSettingsDrawer();
  const canCustomizeSidebar = useCanCustomizeSidebar();
  const isNavigationCustomizationEnabled = useAtomStateValue(
    isNavigationCustomizationEnabledSelector,
  );
  const [position, setPosition] = useState<PositionType>({ x: null, y: null });
  const [targetSectionId, setTargetSectionId] = useState<string | null>(null);
  const { openDropdown } = useOpenDropdown();

  const canOpenContextMenu =
    canCustomizeSidebar &&
    !isSettingsDrawer &&
    !isNavigationCustomizationEnabled;

  const handleContextMenu = (event: MouseEvent<HTMLDivElement>) => {
    const target = event.target instanceof Element ? event.target : null;

    if (
      !canOpenContextMenu ||
      event.defaultPrevented ||
      isDefined(target?.closest('a'))
    ) {
      return;
    }

    event.preventDefault();
    setPosition({ x: event.clientX, y: event.clientY });
    setTargetSectionId(
      target
        ?.closest('[data-navigation-menu-section-id]')
        ?.getAttribute('data-navigation-menu-section-id') ?? null,
    );
    openDropdown({
      dropdownComponentInstanceIdFromProps:
        MAIN_NAVIGATION_DRAWER_CONTEXT_MENU_DROPDOWN_ID,
    });
  };

  return (
    <StyledContextMenuArea onContextMenu={handleContextMenu}>
      {children}
      {canOpenContextMenu && (
        <DropdownRoot
          dropdownId={MAIN_NAVIGATION_DRAWER_CONTEXT_MENU_DROPDOWN_ID}
          type="menu"
        >
          <DropdownContent
            anchor={createVirtualElementFromPosition(position)}
            side="bottom"
            align="start"
            width={GenericDropdownContentWidth.Large}
            aria-label={t`Sidebar actions`}
          >
            <MainNavigationDrawerContextMenuContent
              targetSectionId={targetSectionId}
            />
          </DropdownContent>
        </DropdownRoot>
      )}
    </StyledContextMenuArea>
  );
};
