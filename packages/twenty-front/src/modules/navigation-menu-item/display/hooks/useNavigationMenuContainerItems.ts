import { groupNavigationMenuItemsByContainer } from '@/navigation-menu-item/common/utils/groupNavigationMenuItemsByContainer';
import { useNavigationMenuItemSectionItems } from '@/navigation-menu-item/display/hooks/useNavigationMenuItemSectionItems';
import { useReadableNavigationMenuItems } from '@/navigation-menu-item/display/hooks/useReadableNavigationMenuItems';

export const useNavigationMenuContainerItems = (containerId: string | null) => {
  const items = useNavigationMenuItemSectionItems({ containerId });

  const { isItemReadable, displayTopLevelItems, displayFolderChildrenById } =
    useReadableNavigationMenuItems(
      groupNavigationMenuItemsByContainer({ items, containerId }),
    );

  return {
    isItemReadable,
    topLevelItems: displayTopLevelItems,
    folderChildrenById: displayFolderChildrenById,
  };
};
