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

  const filteredTopLevelItems = topLevelItems.filter((item) =>
    isNavigationMenuItemFolder(item)
      ? isDefined(item.userWorkspaceId) ||
        (filteredFolderChildrenById.get(item.id) ?? []).length > 0
      : isItemReadable(item),
  );

  return { filteredTopLevelItems, filteredFolderChildrenById };
};
