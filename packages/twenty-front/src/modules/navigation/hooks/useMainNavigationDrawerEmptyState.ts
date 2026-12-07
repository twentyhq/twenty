import { isDefined } from 'twenty-shared/utils';
import { NavigationMenuItemType } from 'twenty-shared/types';

import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { isMetadataStoreEntityUpToDateFamilySelector } from '@/metadata-store/states/isMetadataStoreEntityUpToDateFamilySelector';
import { navigationMenuItemsSelector } from '@/navigation-menu-item/common/states/navigationMenuItemsSelector';
import { filterAndSortNavigationMenuItems } from '@/navigation-menu-item/common/utils/filterAndSortNavigationMenuItems';
import { useHasFavorites } from '@/navigation-menu-item/display/sections/favorites/hooks/useHasFavorites';
import { filterWorkspaceNavigationMenuItems } from '@/navigation-menu-item/common/utils/filterWorkspaceNavigationMenuItems';
import { useActiveNavigationMenuTab } from '@/navigation-menu-item/display/hooks/useActiveNavigationMenuTab';
import { useIsHomeNavigationMenuTabHidden } from '@/navigation-menu-item/display/hooks/useIsHomeNavigationMenuTabHidden';
import { useIsNavigationMenuContainerEmpty } from '@/navigation-menu-item/display/hooks/useIsNavigationMenuContainerEmpty';
import { useNavigationMenuContainerItems } from '@/navigation-menu-item/display/hooks/useNavigationMenuContainerItems';
import { useNavigationMenuBuiltInSectionAvailability } from '@/navigation-menu-item/display/hooks/useNavigationMenuBuiltInSectionAvailability';
import { useNavigationMenuItemsData } from '@/navigation-menu-item/display/hooks/useNavigationMenuItemsData';
import { isNavigationMenuItemReadable } from '@/navigation-menu-item/common/utils/isNavigationMenuItemReadable';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { useObjectPermissions } from '@/object-record/hooks/useObjectPermissions';
import { permissionFlagMapSelector } from '@/settings/roles/states/permissionFlagMapSelector';
import { viewsSelector } from '@/views/states/selectors/viewsSelector';
import { useWorkspaceNavigationMenuContainers } from '@/navigation-menu-item/display/hooks/useWorkspaceNavigationMenuContainers';
import { getMainNavigationDrawerEmptyStateReason } from '@/navigation/utils/getMainNavigationDrawerEmptyStateReason';
import { isNavigationMenuTabContentEmpty } from '@/navigation/utils/isNavigationMenuTabContentEmpty';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const useMainNavigationDrawerEmptyState = () => {
  const activeNavigationMenuTab = useActiveNavigationMenuTab();
  const activeNavigationMenuTabId = activeNavigationMenuTab?.id ?? null;
  const isHomeNavigationMenuTabHidden = useIsHomeNavigationMenuTabHidden();
  const isActiveTabEmpty = useIsNavigationMenuContainerEmpty(
    activeNavigationMenuTabId,
  );
  const navigationMenuItems = useAtomStateValue(navigationMenuItemsSelector);
  const { workspaceNavigationMenuItems } = useNavigationMenuItemsData();
  const { topLevelItems } = useNavigationMenuContainerItems(
    activeNavigationMenuTabId,
  );
  const sections = useWorkspaceNavigationMenuContainers({
    type: NavigationMenuItemType.SECTION,
    containerId: activeNavigationMenuTabId,
  });
  const objectMetadataItems = useAtomStateValue(objectMetadataItemsSelector);
  const views = useAtomStateValue(viewsSelector);
  const { objectPermissionsByObjectMetadataId } = useObjectPermissions();
  const permissionFlagMap = useAtomStateValue(permissionFlagMapSelector);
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

  const isEveryTabHidden =
    isHomeNavigationMenuTabHidden && !isDefined(activeNavigationMenuTab);
  const isActiveTabContentEmpty = isNavigationMenuTabContentEmpty({
    topLevelItems,
    sections,
    navigationMenuItems: filterAndSortNavigationMenuItems(
      workspaceNavigationMenuItems,
      views,
      objectMetadataItems,
    ),
    isItemReadable: (item) =>
      isNavigationMenuItemReadable({
        item,
        permissionFlagMap,
        objectMetadataItems,
        views,
        objectPermissionsByObjectMetadataId,
      }),
    isBuiltInSectionAvailable: (builtInSectionKey) =>
      isBuiltInSectionAvailable(builtInSectionKey) &&
      (builtInSectionKey !== 'favorites' || hasFavorites),
  });

  const shouldShowEmptyState =
    isCustomizableSidebarEnabled &&
    areNavigationMenuItemsLoaded &&
    !isLayoutCustomizationModeEnabled &&
    (isEveryTabHidden || isActiveTabContentEmpty);

  const getEmptyStateReason = () => {
    if (!shouldShowEmptyState) {
      return null;
    }

    const workspaceNavigationMenuItemsBeforeRules =
      filterWorkspaceNavigationMenuItems(navigationMenuItems).filter(
        (navigationMenuItem) =>
          hasFavorites || navigationMenuItem.builtInSectionKey !== 'favorites',
      );

    return getMainNavigationDrawerEmptyStateReason({
      isEveryTabHidden,
      activeNavigationMenuTabId,
      workspaceNavigationMenuItemsBeforeRules,
    });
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
