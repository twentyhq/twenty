import { NavigationMenuItemType } from 'twenty-shared/types';

import { isNavigationMenuItemBuiltInSection } from '@/navigation-menu-item/common/utils/isNavigationMenuItemBuiltInSection';
import { type MainNavigationDrawerEmptyStateReason } from '@/navigation/types/MainNavigationDrawerEmptyStateReason';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';

export const getMainNavigationDrawerEmptyStateReason = ({
  isEveryTabHidden,
  activeNavigationMenuTabId,
  workspaceNavigationMenuItemsBeforeRules,
}: {
  isEveryTabHidden: boolean;
  activeNavigationMenuTabId: string | null;
  workspaceNavigationMenuItemsBeforeRules: Pick<
    NavigationMenuItem,
    'id' | 'parentId' | 'type' | 'builtInSectionKey'
  >[];
}): MainNavigationDrawerEmptyStateReason => {
  if (isEveryTabHidden) {
    return 'hidden-tab';
  }

  const tabChildren = workspaceNavigationMenuItemsBeforeRules.filter(
    (navigationMenuItem) =>
      (navigationMenuItem.parentId ?? null) === activeNavigationMenuTabId &&
      navigationMenuItem.type !== NavigationMenuItemType.TAB,
  );
  const tabSectionIds = tabChildren
    .filter(
      (navigationMenuItem) =>
        navigationMenuItem.type === NavigationMenuItemType.SECTION,
    )
    .map((section) => section.id);
  const hasItemsBeforeRules =
    tabChildren.some(
      (navigationMenuItem) =>
        navigationMenuItem.type !== NavigationMenuItemType.SECTION ||
        isNavigationMenuItemBuiltInSection(navigationMenuItem),
    ) ||
    workspaceNavigationMenuItemsBeforeRules.some((navigationMenuItem) =>
      tabSectionIds.includes(navigationMenuItem.parentId ?? ''),
    );

  return hasItemsBeforeRules ? 'hidden-tab' : 'empty-tab';
};
