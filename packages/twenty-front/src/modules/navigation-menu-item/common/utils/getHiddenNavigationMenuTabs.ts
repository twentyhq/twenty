import { NavigationMenuItemType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { isHomeNavigationMenuTab } from '@/navigation-menu-item/common/utils/isHomeNavigationMenuTab';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';

export const getHiddenNavigationMenuTabs = <
  TNavigationMenuItem extends Pick<
    NavigationMenuItem,
    'id' | 'type' | 'parentId' | 'position' | 'universalIdentifier'
  >,
>({
  workspaceNavigationMenuItemsWithHidden,
  visibleIds,
}: {
  workspaceNavigationMenuItemsWithHidden: TNavigationMenuItem[];
  visibleIds: Set<string>;
}): TNavigationMenuItem[] =>
  workspaceNavigationMenuItemsWithHidden
    .filter(
      (item) =>
        item.type === NavigationMenuItemType.TAB &&
        !isDefined(item.parentId) &&
        !isHomeNavigationMenuTab(item) &&
        !visibleIds.has(item.id),
    )
    .toSorted((tabA, tabB) => tabA.position - tabB.position);
