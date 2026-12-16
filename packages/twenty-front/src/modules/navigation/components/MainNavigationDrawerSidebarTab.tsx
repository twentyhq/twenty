import { styled } from '@linaria/react';
import { useContext } from 'react';
import {
  INBOX_ATTENTION_LEVEL,
  type InboxAttentionLevel,
} from 'twenty-shared/ai';

import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { useGetNavigationMenuTabDisplay } from '@/navigation-menu-item/display/hooks/useGetNavigationMenuTabDisplay';
import { selectedNavigationMenuItemIdInEditModeState } from '@/navigation-menu-item/common/states/selectedNavigationMenuItemIdInEditModeState';
import { type NamedNavigationMenuItem } from '@/navigation-menu-item/common/types/NamedNavigationMenuItem';
import { useGetNavigationMenuTabLabel } from '@/navigation-menu-item/display/hooks/useGetNavigationMenuTabLabel';
import { useGetNavigationMenuTabAttentionLabel } from '@/navigation-menu-item/display/hooks/useGetNavigationMenuTabAttentionLabel';
import { NavigationMenuCustomizeSidebarMenuContent } from '@/navigation-menu-item/edit/components/NavigationMenuCustomizeSidebarMenuContent';
import { NavigationMenuTabMenuContent } from '@/navigation-menu-item/edit/components/NavigationMenuTabMenuContent';
import { MainNavigationDrawerTab } from '@/navigation/components/MainNavigationDrawerTab';
import { MainNavigationDrawerTabMenu } from '@/navigation/components/MainNavigationDrawerTabMenu';
import { StyledNavigationDrawerAttentionDot } from '@/navigation/components/StyledNavigationDrawerAttentionDot';
import { useCanCustomizeSidebar } from '@/navigation/hooks/useCanCustomizeSidebar';
import { useSwitchNavigationDrawerTab } from '@/navigation/hooks/useSwitchNavigationDrawerTab';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { DragDropItemSortableHandleRefContext } from '@/ui/utilities/drag-and-drop/context/DragDropItemSortableHandleRefContext';

const StyledAnchor = styled.span`
  display: flex;
  min-width: 0;
`;

type MainNavigationDrawerSidebarTabProps = {
  tab: Pick<NamedNavigationMenuItem, 'id' | 'name' | 'icon'>;
  isActive: boolean;
  isExpanded: boolean;
  shouldShowTooltip: boolean;
  isLabelHidden: boolean;
  attentionLevel: InboxAttentionLevel;
};

export const MainNavigationDrawerSidebarTab = ({
  tab,
  isActive,
  isExpanded,
  shouldShowTooltip,
  isLabelHidden,
  attentionLevel,
}: MainNavigationDrawerSidebarTabProps) => {
  const getNavigationMenuTabDisplay = useGetNavigationMenuTabDisplay();
  const getNavigationMenuTabAttentionLabel =
    useGetNavigationMenuTabAttentionLabel();
  const getNavigationMenuTabLabel = useGetNavigationMenuTabLabel();
  const tabLabel = getNavigationMenuTabLabel(tab);
  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );
  const [
    selectedNavigationMenuItemIdInEditMode,
    setSelectedNavigationMenuItemIdInEditMode,
  ] = useAtomState(selectedNavigationMenuItemIdInEditModeState);
  const canCustomizeSidebar = useCanCustomizeSidebar();
  const { switchToNavigationMenuTab } = useSwitchNavigationDrawerTab();
  const sortableHandleRef = useContext(DragDropItemSortableHandleRefContext);
  const dropdownId = `navigation-menu-tab-menu-${tab.id}`;
  const isTabMenuAvailable =
    isLayoutCustomizationModeEnabled || canCustomizeSidebar;

  const selectTab = () => {
    setSelectedNavigationMenuItemIdInEditMode((selectedId) =>
      selectedId === tab.id ? null : selectedId,
    );
    switchToNavigationMenuTab(tab.id);
  };

  const handleClick = () => {
    if (isActive && isTabMenuAvailable) {
      return;
    }

    selectTab();
  };

  const handleTabMenuOpenChange = (isOpen: boolean) => {
    if (isOpen && isLayoutCustomizationModeEnabled) {
      setSelectedNavigationMenuItemIdInEditMode(tab.id);
    }
  };

  const tabButton = (
    <MainNavigationDrawerTab
      ref={sortableHandleRef}
      data-navigation-drawer-tab-key={tab.id}
      Icon={getNavigationMenuTabDisplay(tab).Icon}
      label={tabLabel}
      isActive={isActive}
      isExpanded={isExpanded}
      isDisabled={false}
      tooltip={tabLabel}
      shouldShowTooltip={shouldShowTooltip}
      isLabelHidden={isLabelHidden}
      onClick={handleClick}
      isSelectedInEditMode={
        isLayoutCustomizationModeEnabled &&
        isActive &&
        selectedNavigationMenuItemIdInEditMode === tab.id
      }
      ariaLabel={getNavigationMenuTabAttentionLabel({
        tabName: tabLabel,
        attentionLevel,
      })}
      iconAccessory={
        attentionLevel !== INBOX_ATTENTION_LEVEL.NONE && (
          <StyledNavigationDrawerAttentionDot
            data-attention-level={attentionLevel}
            aria-hidden="true"
          />
        )
      }
    />
  );

  if (!isTabMenuAvailable) {
    return <StyledAnchor>{tabButton}</StyledAnchor>;
  }

  return (
    <MainNavigationDrawerTabMenu
      dropdownId={dropdownId}
      tabId={tab.id}
      tabButton={tabButton}
      isActive={isActive}
      isTabButtonTrigger={isActive}
      onSelect={selectTab}
      onOpenChange={handleTabMenuOpenChange}
    >
      {isLayoutCustomizationModeEnabled ? (
        <NavigationMenuTabMenuContent tab={tab} />
      ) : (
        <NavigationMenuCustomizeSidebarMenuContent tabId={tab.id} />
      )}
    </MainNavigationDrawerTabMenu>
  );
};
