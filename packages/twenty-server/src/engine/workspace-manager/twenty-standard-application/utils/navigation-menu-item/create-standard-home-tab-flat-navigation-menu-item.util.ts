import { type FlatNavigationMenuItem } from 'src/engine/metadata-modules/flat-navigation-menu-item/types/flat-navigation-menu-item.type';
import { NavigationMenuItemType } from 'src/engine/metadata-modules/navigation-menu-item/enums/navigation-menu-item-type.enum';
import { STANDARD_NAVIGATION_MENU_ITEMS } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-navigation-menu-item.constant';
import { createStandardNavigationMenuItemFolderFlatMetadata } from 'src/engine/workspace-manager/twenty-standard-application/utils/navigation-menu-item/create-standard-navigation-menu-item-folder-flat-metadata.util';

export const createStandardHomeTabFlatNavigationMenuItem = ({
  navigationMenuItemId,
  workspaceId,
  twentyStandardApplicationId,
  now,
}: {
  navigationMenuItemId: string;
  workspaceId: string;
  twentyStandardApplicationId: string;
  now: string;
}): FlatNavigationMenuItem => {
  const homeTabDefinition = STANDARD_NAVIGATION_MENU_ITEMS.homeTab;

  return {
    ...createStandardNavigationMenuItemFolderFlatMetadata({
      universalIdentifier: homeTabDefinition.universalIdentifier,
      name: homeTabDefinition.name,
      icon: homeTabDefinition.icon,
      color: null,
      position: homeTabDefinition.position,
      navigationMenuItemId,
      workspaceId,
      twentyStandardApplicationId,
      now,
    }),
    type: NavigationMenuItemType.TAB,
  };
};
