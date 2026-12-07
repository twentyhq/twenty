import { NavigationMenuItemType } from 'twenty-shared/types';

import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { isMetadataStoreEntityUpToDateFamilySelector } from '@/metadata-store/states/isMetadataStoreEntityUpToDateFamilySelector';
import { useActiveNavigationMenuTab } from '@/navigation-menu-item/display/hooks/useActiveNavigationMenuTab';
import { useIsEveryNavigationMenuTabHidden } from '@/navigation-menu-item/display/hooks/useIsEveryNavigationMenuTabHidden';
import { useIsNavigationMenuContainerEmpty } from '@/navigation-menu-item/display/hooks/useIsNavigationMenuContainerEmpty';
import { useNavigationMenuBuiltInSectionAvailability } from '@/navigation-menu-item/display/hooks/useNavigationMenuBuiltInSectionAvailability';
import { useNavigationMenuContainerItems } from '@/navigation-menu-item/display/hooks/useNavigationMenuContainerItems';
import { useSortedNavigationMenuItems } from '@/navigation-menu-item/display/hooks/useSortedNavigationMenuItems';
import { useWorkspaceNavigationMenuContainers } from '@/navigation-menu-item/display/hooks/useWorkspaceNavigationMenuContainers';
import { useHasFavorites } from '@/navigation-menu-item/display/sections/favorites/hooks/useHasFavorites';
import { type MainNavigationDrawerEmptyStateReason } from '@/navigation/types/MainNavigationDrawerEmptyStateReason';
import { isNavigationMenuTabContentEmpty } from '@/navigation/utils/isNavigationMenuTabContentEmpty';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const useMainNavigationDrawerEmptyState = () => {
  const activeNavigationMenuTab = useActiveNavigationMenuTab();
  const activeNavigationMenuTabId = activeNavigationMenuTab?.id ?? null;
  const isEveryTabHidden = useIsEveryNavigationMenuTabHidden();
  const isActiveTabEmpty = useIsNavigationMenuContainerEmpty(
    activeNavigationMenuTabId,
  );
  const { isItemReadable } = useNavigationMenuContainerItems(
    activeNavigationMenuTabId,
  );
  const { workspaceNavigationMenuItemsSorted } = useSortedNavigationMenuItems();
  const sections = useWorkspaceNavigationMenuContainers({
    type: NavigationMenuItemType.SECTION,
    containerId: activeNavigationMenuTabId,
  });
  const { isBuiltInSectionAvailable } =
    useNavigationMenuBuiltInSectionAvailability();
  const hasFavorites = useHasFavorites();
  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );
  const areNavigationMenuItemsLoaded = useAtomFamilySelectorValue(
    isMetadataStoreEntityUpToDateFamilySelector,
    'navigationMenuItems',
  );
  const isCustomizableSidebarEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_CUSTOMIZABLE_SIDEBAR_ENABLED,
  );

  const isBuiltInSectionShown = (
    builtInSectionKey: string | null | undefined,
  ) => builtInSectionKey !== 'favorites' || hasFavorites;

  const isTabContentEmptyAfterRules = isNavigationMenuTabContentEmpty({
    tabId: activeNavigationMenuTabId,
    sections,
    navigationMenuItems: workspaceNavigationMenuItemsSorted,
    isItemReadable,
    isBuiltInSectionAvailable: (builtInSectionKey) =>
      isBuiltInSectionAvailable(builtInSectionKey) &&
      isBuiltInSectionShown(builtInSectionKey),
  });

  const shouldShowEmptyState =
    isCustomizableSidebarEnabled &&
    areNavigationMenuItemsLoaded &&
    !isLayoutCustomizationModeEnabled &&
    (isEveryTabHidden || isTabContentEmptyAfterRules);

  const getEmptyStateReason =
    (): MainNavigationDrawerEmptyStateReason | null => {
      if (!shouldShowEmptyState) {
        return null;
      }

      if (isEveryTabHidden) {
        return 'hidden-tab';
      }

      const isTabContentEmptyBeforeRules = isNavigationMenuTabContentEmpty({
        tabId: activeNavigationMenuTabId,
        sections,
        navigationMenuItems: workspaceNavigationMenuItemsSorted,
        isItemReadable: () => true,
        isBuiltInSectionAvailable: isBuiltInSectionShown,
      });

      return isTabContentEmptyBeforeRules ? 'empty-tab' : 'hidden-tab';
    };

  return {
    activeNavigationMenuTab,
    emptyStateReason: getEmptyStateReason(),
    isEditingEmptyTab:
      isCustomizableSidebarEnabled &&
      isLayoutCustomizationModeEnabled &&
      isActiveTabEmpty,
  };
};
