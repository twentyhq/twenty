import { NAVIGATION_MENU_ITEM_CONTAINER_TYPES } from 'src/engine/metadata-modules/flat-navigation-menu-item/constants/navigation-menu-item-container-types.constant';
import { type CreateNavigationMenuItemInput } from 'src/engine/metadata-modules/navigation-menu-item/dtos/create-navigation-menu-item.input';

export const getNavigationMenuItemCreationRank = (
  type: CreateNavigationMenuItemInput['type'],
): number => {
  const rank = NAVIGATION_MENU_ITEM_CONTAINER_TYPES.findIndex(
    (containerType) => containerType === type,
  );

  return rank === -1 ? NAVIGATION_MENU_ITEM_CONTAINER_TYPES.length : rank;
};
