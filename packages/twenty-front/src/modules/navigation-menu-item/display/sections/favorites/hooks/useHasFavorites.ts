import { isDefined } from 'twenty-shared/utils';

import { useSortedNavigationMenuItems } from '@/navigation-menu-item/display/hooks/useSortedNavigationMenuItems';

export const useHasFavorites = () => {
  const { navigationMenuItemsSorted } = useSortedNavigationMenuItems();

  return navigationMenuItemsSorted.some((item) => !isDefined(item.parentId));
};
