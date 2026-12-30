import { type NavigationMenuItem } from '~/generated-metadata/graphql';

import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { filterReadableNavigationMenuItems } from '@/navigation-menu-item/common/utils/filterReadableNavigationMenuItems';
import { isNavigationMenuItemReadable } from '@/navigation-menu-item/common/utils/isNavigationMenuItemReadable';
import { hasNativePageFeatureFlag } from '@/navigation-menu-item/display/native-page/utils/hasNativePageFeatureFlag';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { useObjectPermissions } from '@/object-record/hooks/useObjectPermissions';
import { permissionFlagMapSelector } from '@/settings/roles/states/permissionFlagMapSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { viewsSelector } from '@/views/states/selectors/viewsSelector';
import { useWorkspaceFeatureFlagsMap } from '@/workspace/hooks/useWorkspaceFeatureFlagsMap';

type UseReadableNavigationMenuItemsArgs = {
  topLevelItems: NavigationMenuItem[];
  folderChildrenById: Map<string, NavigationMenuItem[]>;
};

export const useReadableNavigationMenuItems = ({
  topLevelItems,
  folderChildrenById,
}: UseReadableNavigationMenuItemsArgs) => {
  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );
  const objectMetadataItems = useAtomStateValue(objectMetadataItemsSelector);
  const views = useAtomStateValue(viewsSelector);
  const { objectPermissionsByObjectMetadataId } = useObjectPermissions();
  const permissionFlagMap = useAtomStateValue(permissionFlagMapSelector);

  const featureFlagsMap = useWorkspaceFeatureFlagsMap();

  const isItemReleased = (item: NavigationMenuItem) =>
    hasNativePageFeatureFlag({ item, featureFlagsMap });

  const isItemReadable = (item: NavigationMenuItem) =>
    isItemReleased(item) &&
    isNavigationMenuItemReadable({
      item,
      permissionFlagMap,
      objectMetadataItems,
      views,
      objectPermissionsByObjectMetadataId,
    });

  const { filteredTopLevelItems, filteredFolderChildrenById } =
    filterReadableNavigationMenuItems({
      topLevelItems,
      folderChildrenById,
      isItemReadable,
    });

  const displayTopLevelItems = isLayoutCustomizationModeEnabled
    ? topLevelItems.filter(isItemReleased)
    : filteredTopLevelItems;
  const displayFolderChildrenById = isLayoutCustomizationModeEnabled
    ? new Map(
        [...folderChildrenById].map(([folderId, children]) => [
          folderId,
          children.filter(isItemReleased),
        ]),
      )
    : filteredFolderChildrenById;

  return {
    isItemReadable,
    filteredTopLevelItems,
    filteredFolderChildrenById,
    displayTopLevelItems,
    displayFolderChildrenById,
  };
};
