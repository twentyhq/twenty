import { isDefined } from 'twenty-shared/utils';

import { isNavigationMenuItemFolder } from '@/navigation-menu-item/common/utils/isNavigationMenuItemFolder';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';

export const filterReadableNavigationMenuItems = <
  TItem extends Pick<NavigationMenuItem, 'id' | 'type' | 'userWorkspaceId'>,
>({
  topLevelItems,
  folderChildrenById,
  isItemReadable,
}: {
  topLevelItems: TItem[];
  folderChildrenById: Map<string, TItem[]>;
  isItemReadable: (item: TItem) => boolean;
}) => {
  const filteredFolderChildrenById = new Map<string, TItem[]>();

  for (const [folderId, children] of folderChildrenById) {
    filteredFolderChildrenById.set(folderId, children.filter(isItemReadable));
  }

  const isTopLevelItemShown = (item: TItem) => {
    if (!isNavigationMenuItemFolder(item)) {
      return isItemReadable(item);
    }

    if (isDefined(item.userWorkspaceId)) {
      return true;
    }

    return (filteredFolderChildrenById.get(item.id) ?? []).length > 0;
  };

  const filteredTopLevelItems = topLevelItems.filter(isTopLevelItemShown);

  return { filteredTopLevelItems, filteredFolderChildrenById };
};
