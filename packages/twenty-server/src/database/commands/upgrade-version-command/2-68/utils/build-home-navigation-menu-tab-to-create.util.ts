import { type FlatNavigationMenuItem } from 'src/engine/metadata-modules/flat-navigation-menu-item/types/flat-navigation-menu-item.type';
import { NavigationMenuItemType } from 'src/engine/metadata-modules/navigation-menu-item/enums/navigation-menu-item-type.enum';
import { createStandardNavigationMenuItemFolderFlatMetadata } from 'src/engine/workspace-manager/twenty-standard-application/utils/navigation-menu-item/create-standard-navigation-menu-item-folder-flat-metadata.util';

export const HOME_NAVIGATION_MENU_TAB_UNIVERSAL_IDENTIFIER =
  '20202020-b01b-4b1b-8b1b-c0aba11c001b';

export const buildHomeNavigationMenuTabToCreate = ({
  navigationMenuItemId,
  workspaceId,
  twentyStandardApplicationId,
  now,
}: {
  navigationMenuItemId: string;
  workspaceId: string;
  twentyStandardApplicationId: string;
  now: string;
}): FlatNavigationMenuItem => ({
  ...createStandardNavigationMenuItemFolderFlatMetadata({
    universalIdentifier: HOME_NAVIGATION_MENU_TAB_UNIVERSAL_IDENTIFIER,
    name: 'Home',
    icon: 'IconHome',
    color: null,
    position: -1,
    navigationMenuItemId,
    workspaceId,
    twentyStandardApplicationId,
    now,
  }),
  type: NavigationMenuItemType.TAB,
});
