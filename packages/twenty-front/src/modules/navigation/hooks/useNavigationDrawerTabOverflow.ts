import { useCallback, useRef, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { type NamedNavigationMenuItem } from '@/navigation-menu-item/common/types/NamedNavigationMenuItem';
import { type NavigationDrawerTabOption } from '@/navigation/hooks/useNavigationDrawerTabs';
import { getVisibleOverflowableItemCount } from '@/navigation/utils/getVisibleOverflowableItemCount';
import { NAVIGATION_DRAWER_COLLAPSED_BUTTON_SIZE } from '@/ui/navigation/navigation-drawer/constants/NavigationDrawerCollapsedButtonSize';
import { NAVIGATION_DRAWER_TABS } from '@/ui/navigation/states/navigationDrawerTabs';

export const useNavigationDrawerTabOverflow = ({
  drawerTabs,
  navigationMenuTabs,
  isPinnedToBottom,
  isExpanded,
  isLayoutCustomizationModeEnabled,
  isCustomizableSidebarEnabled,
  isHomeNavigationMenuTabHidden,
}: {
  drawerTabs: NavigationDrawerTabOption[];
  navigationMenuTabs: NamedNavigationMenuItem[];
  isPinnedToBottom: boolean;
  isExpanded: boolean;
  isLayoutCustomizationModeEnabled: boolean;
  isCustomizableSidebarEnabled: boolean;
  isHomeNavigationMenuTabHidden: boolean;
}) => {
  const switcherRef = useRef<HTMLDivElement>(null);
  const [switcherWidth, setSwitcherWidth] = useState<number | null>(null);
  const [switcherGap, setSwitcherGap] = useState(0);

  const handleSwitcherDimensionChange = useCallback(
    ({ width }: { width: number }) => {
      if (!isExpanded) {
        return;
      }

      setSwitcherWidth(width);

      if (isDefined(switcherRef.current)) {
        setSwitcherGap(
          parseFloat(getComputedStyle(switcherRef.current).columnGap) || 0,
        );
      }
    },
    [isExpanded],
  );

  const isSettingsTabShown =
    !isLayoutCustomizationModeEnabled &&
    drawerTabs.some(({ tab }) => tab === NAVIGATION_DRAWER_TABS.SETTINGS);
  const isAddTabButtonShown =
    isLayoutCustomizationModeEnabled && isCustomizableSidebarEnabled;
  const fixedItemCount = drawerTabs.filter(
    ({ tab }) =>
      tab !== NAVIGATION_DRAWER_TABS.SETTINGS &&
      !(
        tab === NAVIGATION_DRAWER_TABS.NAVIGATION_MENU &&
        isHomeNavigationMenuTabHidden
      ),
  ).length;
  const overflowableItemCount =
    navigationMenuTabs.length +
    (isSettingsTabShown ? 1 : 0) +
    (isAddTabButtonShown ? 1 : 0);
  const visibleOverflowableItemCount =
    isPinnedToBottom && isExpanded && isDefined(switcherWidth)
      ? getVisibleOverflowableItemCount({
          availableWidth: switcherWidth,
          itemWidth: NAVIGATION_DRAWER_COLLAPSED_BUTTON_SIZE,
          gap: switcherGap,
          overflowableItemCount,
          fixedItemCount,
        })
      : overflowableItemCount;
  const isTrailingItemVisible =
    visibleOverflowableItemCount > navigationMenuTabs.length;
  const isSettingsTabVisible = isSettingsTabShown && isTrailingItemVisible;

  return {
    switcherRef,
    handleSwitcherDimensionChange,
    visibleNavigationMenuTabs: navigationMenuTabs.slice(
      0,
      visibleOverflowableItemCount,
    ),
    hiddenNavigationMenuTabs: navigationMenuTabs.slice(
      visibleOverflowableItemCount,
    ),
    displayedDrawerTabs: drawerTabs.filter(
      ({ tab }) =>
        tab !== NAVIGATION_DRAWER_TABS.SETTINGS || isSettingsTabVisible,
    ),
    isSettingsTabInMoreMenu: isSettingsTabShown && !isTrailingItemVisible,
    isAddTabButtonVisible: isAddTabButtonShown && isTrailingItemVisible,
    isAddTabInMoreMenu: isAddTabButtonShown && !isTrailingItemVisible,
  };
};
