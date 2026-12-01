import { NavigationMenuItemType } from 'twenty-shared/types';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useCallback, useRef, useState } from 'react';
import { Badge } from 'twenty-ui/primitives/data-display';
import { themeCssVariables } from 'twenty-ui/theme';
import { isDefined } from 'twenty-shared/utils';

import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { useActiveNavigationMenuTab } from '@/navigation-menu-item/display/hooks/useActiveNavigationMenuTab';
import { useGetNavigationMenuTabAttentionLabel } from '@/navigation-menu-item/display/hooks/useGetNavigationMenuTabAttentionLabel';
import { useNavigationMenuChatAttention } from '@/navigation-menu-item/display/hooks/useNavigationMenuChatAttention';
import { useWorkspaceNavigationMenuContainers } from '@/navigation-menu-item/display/hooks/useWorkspaceNavigationMenuContainers';
import { MainNavigationDrawerAddTabButton } from '@/navigation/components/MainNavigationDrawerAddTabButton';
import { MainNavigationDrawerMoreTabsButton } from '@/navigation/components/MainNavigationDrawerMoreTabsButton';
import { MainNavigationDrawerSidebarTab } from '@/navigation/components/MainNavigationDrawerSidebarTab';
import { MainNavigationDrawerSortableTab } from '@/navigation/components/MainNavigationDrawerSortableTab';
import { MainNavigationDrawerTabReorder } from '@/navigation/components/MainNavigationDrawerTabReorder';
import { MainNavigationDrawerTab } from '@/navigation/components/MainNavigationDrawerTab';
import { StyledNavigationDrawerAttentionDot } from '@/navigation/components/StyledNavigationDrawerAttentionDot';
import { MainNavigationDrawerTabDropTarget } from '@/navigation/components/MainNavigationDrawerTabDropTarget';
import { useActiveNavigationDrawerTab } from '@/navigation/hooks/useActiveNavigationDrawerTab';
import { useIsNavigationDrawerContentExpanded } from '@/ui/navigation/navigation-drawer/hooks/useIsNavigationDrawerContentExpanded';
import { useNavigationDrawerTabs } from '@/navigation/hooks/useNavigationDrawerTabs';
import { useSwitchNavigationDrawerTab } from '@/navigation/hooks/useSwitchNavigationDrawerTab';
import { getVisibleOverflowableItemCount } from '@/navigation/utils/getVisibleOverflowableItemCount';
import { NAVIGATION_DRAWER_COLLAPSED_BUTTON_SIZE } from '@/ui/navigation/navigation-drawer/constants/NavigationDrawerCollapsedButtonSize';
import { NodeDimensionEffect } from '@/ui/utilities/dimensions/components/NodeDimensionEffect';
import { NAVIGATION_DRAWER_TABS } from '@/ui/navigation/states/navigationDrawerTabs';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';
import { useIsMobile } from 'twenty-ui/utilities';

const MAX_DISPLAYED_UNREAD_COUNT = 99;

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

const StyledUnreadBadge = styled.span`
  pointer-events: none;
  position: absolute;
  right: calc(-1 * ${themeCssVariables.spacing['1.5']});
  top: calc(-1 * ${themeCssVariables.spacing['1.5']});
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
  const { getTabChatAttention, unreadOpenThreadCount } =
    useNavigationMenuChatAttention();
  const getNavigationMenuTabAttentionLabel =
    useGetNavigationMenuTabAttentionLabel();
  const isAiChatInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );
  const isCustomizableSidebarEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_CUSTOMIZABLE_SIDEBAR_ENABLED,
  );
  const switcherRef = useRef<HTMLDivElement>(null);
  const [switcherWidth, setSwitcherWidth] = useState<number | null>(null);
  const [switcherGap, setSwitcherGap] = useState(0);

  const handleSwitcherDimensionChange = useCallback(
    ({ width }: { width: number }) => {
      setSwitcherWidth(width);

      if (isDefined(switcherRef.current)) {
        setSwitcherGap(
          parseFloat(getComputedStyle(switcherRef.current).columnGap) || 0,
        );
      }
    },
    [],
  );

  const disabledAiTabTooltip = isAiChatInboxEnabled
    ? t`Finish editing the layout to open Inbox`
    : t`Finish editing the layout to open AI`;

  const isOnlyOneTabVisible =
    drawerTabs.length + navigationMenuTabs.length <= 1;

  if (
    drawerTabs.length === 0 ||
    (isPinnedToBottom &&
      !isLayoutCustomizationModeEnabled &&
      isOnlyOneTabVisible)
  ) {
    return null;
  }

  const shouldShowTooltips = (!isExpanded && !isMobile) || isPinnedToBottom;
  const shouldCollapseOverflowingTabs =
    isPinnedToBottom && isExpanded && isDefined(switcherWidth);
  const isSettingsTabShown =
    !isLayoutCustomizationModeEnabled &&
    drawerTabs.some(({ tab }) => tab === NAVIGATION_DRAWER_TABS.SETTINGS);
  const fixedDrawerTabs = drawerTabs.filter(
    ({ tab }) => tab !== NAVIGATION_DRAWER_TABS.SETTINGS,
  );
  const isAddTabButtonShown =
    isLayoutCustomizationModeEnabled && isCustomizableSidebarEnabled;
  const overflowableItemCount =
    navigationMenuTabs.length +
    (isSettingsTabShown ? 1 : 0) +
    (isAddTabButtonShown ? 1 : 0);
  const visibleOverflowableItemCount = shouldCollapseOverflowingTabs
    ? getVisibleOverflowableItemCount({
        availableWidth: switcherWidth,
        itemWidth: NAVIGATION_DRAWER_COLLAPSED_BUTTON_SIZE,
        gap: switcherGap,
        overflowableItemCount,
        fixedItemCount: fixedDrawerTabs.length,
      })
    : overflowableItemCount;
  const visibleNavigationMenuTabs = navigationMenuTabs.slice(
    0,
    visibleOverflowableItemCount,
  );
  const hiddenNavigationMenuTabs = navigationMenuTabs.slice(
    visibleOverflowableItemCount,
  );
  const isTrailingItemVisible =
    visibleOverflowableItemCount > navigationMenuTabs.length;
  const isSettingsTabVisible = isSettingsTabShown && isTrailingItemVisible;
  const isSettingsTabInMoreMenu = isSettingsTabShown && !isTrailingItemVisible;
  const isAddTabButtonVisible = isAddTabButtonShown && isTrailingItemVisible;
  const isAddTabInMoreMenu = isAddTabButtonShown && !isTrailingItemVisible;
  const displayedDrawerTabs = drawerTabs.filter(
    ({ tab }) =>
      tab !== NAVIGATION_DRAWER_TABS.SETTINGS || isSettingsTabVisible,
  );
  const isTabContentShown = (isActive: boolean) => isActive && isExpanded;

  return (
    <StyledSwitcher
      ref={switcherRef}
      isExpanded={isExpanded}
      isPinnedToBottom={isPinnedToBottom}
      role="group"
      aria-label={t`Navigation modes`}
    >
      {isCustomizableSidebarEnabled && <MainNavigationDrawerTabReorder />}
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
        // Inside the inbox, its Open item already shows what is unread
        const isUnread =
          isAiChatInboxEnabled &&
          drawerTab === NAVIGATION_DRAWER_TABS.AI_CHAT_HISTORY &&
          unreadOpenThreadCount > 0 &&
          !isActive;
        const isDisabled =
          drawerTab === NAVIGATION_DRAWER_TABS.AI_CHAT_HISTORY &&
          isLayoutCustomizationModeEnabled;
        const homeChatAttention =
          drawerTab === NAVIGATION_DRAWER_TABS.NAVIGATION_MENU &&
          !isTabContentShown(isActive)
            ? getTabChatAttention(null)
            : null;

        const drawerTabButton = (
          <MainNavigationDrawerTab
            key={drawerTab}
            Icon={Icon}
            label={label}
            isActive={isActive}
            isExpanded={isExpanded}
            isDisabled={isDisabled}
            tooltip={isDisabled ? disabledAiTabTooltip : label}
            shouldShowTooltip={shouldShowTooltips}
            isLabelHidden={isPinnedToBottom}
            ariaLabel={
              isUnread
                ? t`${label}, ${unreadOpenThreadCount} unread`
                : getNavigationMenuTabAttentionLabel({
                    tabName: label,
                    attention: homeChatAttention,
                  })
            }
            onClick={() => switchNavigationDrawerTab(drawerTab)}
            iconAccessory={
              <>
                {isDefined(homeChatAttention) && (
                  <StyledNavigationDrawerAttentionDot
                    data-attention={homeChatAttention}
                    aria-hidden="true"
                  />
                )}
                {isUnread && (
                  <Badge
                    render={<StyledUnreadBadge />}
                    aria-hidden="true"
                    size="xs"
                    color="red"
                    shape={unreadOpenThreadCount < 10 ? 'circle' : 'pill'}
                  >
                    {unreadOpenThreadCount > MAX_DISPLAYED_UNREAD_COUNT
                      ? `${MAX_DISPLAYED_UNREAD_COUNT}+`
                      : unreadOpenThreadCount}
                  </Badge>
                )}
              </>
            }
          />
        );

        if (drawerTab !== NAVIGATION_DRAWER_TABS.NAVIGATION_MENU) {
          return drawerTabButton;
        }

        return [
          <MainNavigationDrawerTabDropTarget key={drawerTab} tabId={null}>
            {drawerTabButton}
          </MainNavigationDrawerTabDropTarget>,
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
                    attention={
                      isTabContentShown(isTabActive)
                        ? null
                        : getTabChatAttention(tab.id)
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
                  getTabAttention={getTabChatAttention}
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
