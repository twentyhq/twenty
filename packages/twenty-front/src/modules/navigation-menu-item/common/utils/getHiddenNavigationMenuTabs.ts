import { NavigationMenuItemType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { isHomeNavigationMenuTab } from '@/navigation-menu-item/common/utils/isHomeNavigationMenuTab';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';

export const getHiddenNavigationMenuTabs = <
  TNavigationMenuItem extends Pick<
    NavigationMenuItem,
    'type' | 'parentId' | 'position' | 'universalIdentifier'
  >,
>(
  hiddenNavigationMenuItems: TNavigationMenuItem[],
): TNavigationMenuItem[] =>
  hiddenNavigationMenuItems
    .filter(
      (item) =>
        item.type === NavigationMenuItemType.TAB &&
        !isDefined(item.parentId) &&
        !isHomeNavigationMenuTab(item),
    )
    .toSorted((tabA, tabB) => tabA.position - tabB.position);
