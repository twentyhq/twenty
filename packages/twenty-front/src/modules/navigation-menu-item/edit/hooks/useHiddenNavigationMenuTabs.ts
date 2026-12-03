import { NavigationMenuItemType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { navigationMenuItemsWithHiddenSelector } from '@/navigation-menu-item/common/states/navigationMenuItemsWithHiddenSelector';
import { filterWorkspaceNavigationMenuItems } from '@/navigation-menu-item/common/utils/filterWorkspaceNavigationMenuItems';
import { isHomeNavigationMenuTab } from '@/navigation-menu-item/common/utils/isHomeNavigationMenuTab';
import { useNavigationMenuItemsData } from '@/navigation-menu-item/display/hooks/useNavigationMenuItemsData';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useHiddenNavigationMenuTabs = () => {
  const navigationMenuItemsWithHidden = useAtomStateValue(
    navigationMenuItemsWithHiddenSelector,
  );
  const { workspaceNavigationMenuItems } = useNavigationMenuItemsData();
  const visibleIds = new Set(workspaceNavigationMenuItems.map(({ id }) => id));

  return filterWorkspaceNavigationMenuItems(navigationMenuItemsWithHidden)
    .filter(
      (item) =>
        item.type === NavigationMenuItemType.TAB &&
        !isDefined(item.parentId) &&
        !isHomeNavigationMenuTab(item) &&
        !visibleIds.has(item.id),
    )
    .sort((tabA, tabB) => tabA.position - tabB.position);
};
