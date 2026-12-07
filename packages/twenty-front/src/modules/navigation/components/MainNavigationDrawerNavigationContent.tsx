import { NavigationMenuItemFolderContentDispatcherEffect } from '@/navigation-menu-item/edit/components/NavigationMenuItemFolderContentDispatcher';
import { useNavigationMenuItemsByFolder } from '@/navigation-menu-item/display/folder/hooks/useNavigationMenuItemsByFolder';
import { MainNavigationDrawerScrollableItems } from '@/navigation/components/MainNavigationDrawerScrollableItems';
import { useCurrentNavigationMenuItemFolderId } from '@/navigation-menu-item/common/hooks/useCurrentNavigationMenuItemFolderId';
import { useActiveNavigationMenuTab } from '@/navigation-menu-item/display/hooks/useActiveNavigationMenuTab';
import { useIsHomeNavigationMenuTabHidden } from '@/navigation-menu-item/display/hooks/useIsHomeNavigationMenuTabHidden';
import { isDefined } from 'twenty-shared/utils';

export const MainNavigationDrawerNavigationContent = () => {
  const [currentNavigationMenuItemFolderId] =
    useCurrentNavigationMenuItemFolderId();
  const { navigationMenuItemsByFolder } = useNavigationMenuItemsByFolder();
  const isHomeNavigationMenuTabHidden = useIsHomeNavigationMenuTabHidden();
  const activeNavigationMenuTab = useActiveNavigationMenuTab();
  const isEveryTabHidden =
    isHomeNavigationMenuTabHidden && !isDefined(activeNavigationMenuTab);

  const openedNavigationMenuItemFolder = isEveryTabHidden
    ? undefined
    : navigationMenuItemsByFolder.find(
        (folder) => folder.id === currentNavigationMenuItemFolderId,
      );

  return (
    <>
      {openedNavigationMenuItemFolder ? (
        <NavigationMenuItemFolderContentDispatcherEffect
          folderName={openedNavigationMenuItemFolder.folderName}
          folderId={openedNavigationMenuItemFolder.id ?? ''}
          navigationMenuItems={
            openedNavigationMenuItemFolder.navigationMenuItems
          }
        />
      ) : (
        <MainNavigationDrawerScrollableItems />
      )}
    </>
  );
};
