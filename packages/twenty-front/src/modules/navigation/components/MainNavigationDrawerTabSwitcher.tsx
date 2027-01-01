import { INBOX_ATTENTION_LEVEL } from 'twenty-shared/ai';
import { NavigationMenuItemType } from 'twenty-shared/types';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { themeCssVariables } from 'twenty-ui/theme';
import { isDefined } from 'twenty-shared/utils';

import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { isNavigationCustomizationEnabledSelector } from '@/layout-customization/states/isNavigationCustomizationEnabledSelector';
import { useActiveNavigationMenuTab } from '@/navigation-menu-item/display/hooks/useActiveNavigationMenuTab';
import { useGetNavigationMenuTabAttentionLabel } from '@/navigation-menu-item/display/hooks/useGetNavigationMenuTabAttentionLabel';
import { useIsHomeNavigationMenuTabHidden } from '@/navigation-menu-item/display/hooks/useIsHomeNavigationMenuTabHidden';
import { useNavigationMenuChatAttention } from '@/navigation-menu-item/display/hooks/useNavigationMenuChatAttention';
import { useWorkspaceNavigationMenuContainers } from '@/navigation-menu-item/display/hooks/useWorkspaceNavigationMenuContainers';
import { MainNavigationDrawerAddTabButton } from '@/navigation/components/MainNavigationDrawerAddTabButton';
import { MainNavigationDrawerHomeTabMenu } from '@/navigation/components/MainNavigationDrawerHomeTabMenu';
import { MainNavigationDrawerMoreTabsButton } from '@/navigation/components/MainNavigationDrawerMoreTabsButton';
import { MainNavigationDrawerSidebarTab } from '@/navigation/components/MainNavigationDrawerSidebarTab';
import { MainNavigationDrawerSortableTab } from '@/navigation/components/MainNavigationDrawerSortableTab';
import { MainNavigationDrawerTabReflowEffect } from '@/navigation/animation/components/MainNavigationDrawerTabReflowEffect';
import { MainNavigationDrawerTabReorder } from '@/navigation/components/MainNavigationDrawerTabReorder';
import { MainNavigationDrawerTab } from '@/navigation/components/MainNavigationDrawerTab';
import { StyledNavigationDrawerAttentionDot } from '@/navigation/components/StyledNavigationDrawerAttentionDot';
import { MainNavigationDrawerTabDropTarget } from '@/navigation/components/MainNavigationDrawerTabDropTarget';
import { useActiveNavigationDrawerTab } from '@/navigation/hooks/useActiveNavigationDrawerTab';
import { useIsNavigationDrawerContentExpanded } from '@/ui/navigation/navigation-drawer/hooks/useIsNavigationDrawerContentExpanded';
import { useNavigationDrawerTabs } from '@/navigation/hooks/useNavigationDrawerTabs';
import { useSwitchNavigationDrawerTab } from '@/navigation/hooks/useSwitchNavigationDrawerTab';
import { useNavigationDrawerTabOverflow } from '@/navigation/hooks/useNavigationDrawerTabOverflow';
import { NodeDimensionEffect } from '@/ui/utilities/dimensions/components/NodeDimensionEffect';
import { NAVIGATION_DRAWER_TABS } from '@/ui/navigation/states/navigationDrawerTabs';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useIsMobile } from 'twenty-ui/utilities';

// Expanded, the row matches the page card header so their borders read as one line.
const StyledSwitcher = styled.div<{
  isExpanded: boolean;
  isPinnedToBottom: boolean;
}>`
  align-items: ${({ isExpanded }) => (isExpanded ? 'center' : 'flex-start')};
  border-bottom: ${({ isExpanded, isPinnedToBottom }) =>
    isExpanded && !isPinnedToBottom
      ? `1px solid ${themeCssVariables.border.color.light}`
      : 'none'};
  box-sizing: border-box;
  display: flex;
  flex: ${({ isExpanded, isPinnedToBottom }) =>
    isExpanded && isPinnedToBottom ? '1 1 0' : '0 1 auto'};
  flex-direction: ${({ isExpanded }) => (isExpanded ? 'row' : 'column')};
  gap: ${({ isExpanded }) =>
    isExpanded
      ? themeCssVariables.spacing['0.5']
      : themeCssVariables.betweenSiblingsGap};
  height: ${({ isExpanded, isPinnedToBottom }) =>
    isExpanded && !isPinnedToBottom ? themeCssVariables.spacing[10] : 'auto'};
  min-width: 0;
`;

type MainNavigationDrawerTabSwitcherProps = {
  isPinnedToBottom?: boolean;
};

export const MainNavigationDrawerTabSwitcher = ({
  isPinnedToBottom = false,
}: MainNavigationDrawerTabSwitcherProps) => {
  const { t } = useLingui();

  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );
  const isNavigationCustomizationEnabled = useAtomStateValue(
    isNavigationCustomizationEnabledSelector,
  );
  const isMobile = useIsMobile();
  const isExpanded = useIsNavigationDrawerContentExpanded();
  const drawerTabs = useNavigationDrawerTabs();
  const activeNavigationDrawerTab = useActiveNavigationDrawerTab();
  const { switchNavigationDrawerTab } = useSwitchNavigationDrawerTab();
  const navigationMenuTabs = useWorkspaceNavigationMenuContainers({
    type: NavigationMenuItemType.TAB,
    containerId: null,
  });
  const activeNavigationMenuTab = useActiveNavigationMenuTab();
  const isHomeNavigationMenuTabHidden = useIsHomeNavigationMenuTabHidden();
  const { getTabChatAttentionLevel } = useNavigationMenuChatAttention();
  const getNavigationMenuTabAttentionLabel =
    useGetNavigationMenuTabAttentionLabel();
  const {
    switcherRef,
    handleSwitcherDimensionChange,
    visibleNavigationMenuTabs,
    hiddenNavigationMenuTabs,
    displayedDrawerTabs,
    isSettingsTabInMoreMenu,
    isAddTabButtonVisible,
    isAddTabInMoreMenu,
  } = useNavigationDrawerTabOverflow({
    drawerTabs,
    navigationMenuTabs,
    isPinnedToBottom,
    isExpanded,
    isLayoutCustomizationModeEnabled,
    isNavigationCustomizationEnabled,
    isHomeNavigationMenuTabHidden,
  });

  const isOnlyOneTabVisible =
    drawerTabs.length + navigationMenuTabs.length <= 1;

  if (
    drawerTabs.length === 0 ||
    (isPinnedToBottom &&
      !isNavigationCustomizationEnabled &&
      isOnlyOneTabVisible)
  ) {
    return null;
  }

  const shouldShowTooltips = (!isExpanded && !isMobile) || isPinnedToBottom;
  const isTabContentShown = (isActive: boolean) => isActive && isExpanded;

  return (
    <StyledSwitcher
      ref={switcherRef}
      isExpanded={isExpanded}
      isPinnedToBottom={isPinnedToBottom}
      role="group"
      aria-label={t`Navigation modes`}
    >
      <MainNavigationDrawerTabReorder />
      <MainNavigationDrawerTabReflowEffect switcherRef={switcherRef} />
      {isPinnedToBottom && (
        <NodeDimensionEffect
          elementRef={switcherRef}
          onDimensionChange={handleSwitcherDimensionChange}
        />
      )}
      {displayedDrawerTabs.map(({ Icon, label, tab: drawerTab }) => {
        const isActive =
          drawerTab === activeNavigationDrawerTab &&
          !(
            drawerTab === NAVIGATION_DRAWER_TABS.NAVIGATION_MENU &&
            isDefined(activeNavigationMenuTab)
          );
        const homeChatAttentionLevel =
          drawerTab === NAVIGATION_DRAWER_TABS.NAVIGATION_MENU &&
          !isTabContentShown(isActive)
            ? getTabChatAttentionLevel(null)
            : INBOX_ATTENTION_LEVEL.NONE;

        const isHomeTabInEditMode =
          drawerTab === NAVIGATION_DRAWER_TABS.NAVIGATION_MENU &&
          isNavigationCustomizationEnabled;

        const drawerTabButton = (
          <MainNavigationDrawerTab
            key={drawerTab}
            data-navigation-drawer-tab-key={drawerTab}
            Icon={Icon}
            label={label}
            isActive={isActive}
            isExpanded={isExpanded}
            tooltip={isHomeTabInEditMode ? t`Standard tab` : label}
            tooltipDescription={
              isHomeTabInEditMode
                ? t`Customizable, but can't be deleted or reordered`
                : undefined
            }
            shouldShowTooltip={shouldShowTooltips || isHomeTabInEditMode}
            isLabelHidden={isPinnedToBottom}
            ariaLabel={getNavigationMenuTabAttentionLabel({
              tabName: label,
              attentionLevel: homeChatAttentionLevel,
            })}
            onClick={() => switchNavigationDrawerTab(drawerTab)}
            iconAccessory={
              homeChatAttentionLevel !== INBOX_ATTENTION_LEVEL.NONE && (
                <StyledNavigationDrawerAttentionDot
                  data-attention-level={homeChatAttentionLevel}
                  aria-hidden="true"
                />
              )
            }
          />
        );

        if (drawerTab !== NAVIGATION_DRAWER_TABS.NAVIGATION_MENU) {
          return drawerTabButton;
        }

        const homeTabButton = !isHomeNavigationMenuTabHidden && (
          <MainNavigationDrawerTabDropTarget key={drawerTab} tabId={null}>
            <MainNavigationDrawerHomeTabMenu
              tabButton={drawerTabButton}
              isActive={isActive}
              onSelect={() => switchNavigationDrawerTab(drawerTab)}
            />
          </MainNavigationDrawerTabDropTarget>
        );

        return [
          homeTabButton,
          ...visibleNavigationMenuTabs.map((tab, index) => {
            const isTabActive = activeNavigationMenuTab?.id === tab.id;

            return (
              <MainNavigationDrawerSortableTab
                key={tab.id}
                tabId={tab.id}
                index={index}
                isLastInGroup={index === visibleNavigationMenuTabs.length - 1}
                isInMoreMenu={false}
              >
                <MainNavigationDrawerTabDropTarget tabId={tab.id}>
                  <MainNavigationDrawerSidebarTab
                    tab={tab}
                    isActive={isTabActive}
                    isExpanded={isExpanded}
                    shouldShowTooltip={shouldShowTooltips}
                    isLabelHidden={isPinnedToBottom}
                    attentionLevel={
                      isTabContentShown(isTabActive)
                        ? INBOX_ATTENTION_LEVEL.NONE
                        : getTabChatAttentionLevel(tab.id)
                    }
                  />
                </MainNavigationDrawerTabDropTarget>
              </MainNavigationDrawerSortableTab>
            );
          }),
          ...(hiddenNavigationMenuTabs.length > 0 ||
          isSettingsTabInMoreMenu ||
          isAddTabInMoreMenu
            ? [
                <MainNavigationDrawerMoreTabsButton
                  key="more-tabs"
                  hiddenTabs={hiddenNavigationMenuTabs}
                  firstHiddenTabIndex={visibleNavigationMenuTabs.length}
                  activeTabId={activeNavigationMenuTab?.id ?? null}
                  isSettingsInMenu={isSettingsTabInMoreMenu}
                  isAddTabInMenu={isAddTabInMoreMenu}
                  isSettingsActive={
                    activeNavigationDrawerTab ===
                    NAVIGATION_DRAWER_TABS.SETTINGS
                  }
                  isExpanded={isExpanded}
                  shouldShowTooltip={shouldShowTooltips}
                  isLabelHidden={isPinnedToBottom}
                  getTabAttentionLevel={getTabChatAttentionLevel}
                />,
              ]
            : []),
          ...(isAddTabButtonVisible
            ? [
                <MainNavigationDrawerAddTabButton
                  key="add-tab"
                  isExpanded={isExpanded}
                  shouldShowTooltip={shouldShowTooltips}
                  isLabelHidden={isPinnedToBottom}
                />,
              ]
            : []),
        ];
      })}
    </StyledSwitcher>
  );
};
