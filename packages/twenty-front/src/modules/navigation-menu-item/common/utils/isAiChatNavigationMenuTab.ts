import { isDefined } from 'twenty-shared/utils';

import { AI_CHAT_BUILT_IN_SECTION_KEYS } from '@/navigation-menu-item/common/constants/AiChatBuiltInSectionKeys';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';

type NavigationMenuTabChild = Pick<
  NavigationMenuItem,
  'id' | 'parentId' | 'position' | 'builtInSectionKey'
>;

export const isAiChatNavigationMenuTab = ({
  tabId,
  visibleNavigationMenuItems,
  navigationMenuItemsWithHidden,
  isBuiltInSectionAvailable,
}: {
  tabId: string;
  visibleNavigationMenuItems: NavigationMenuTabChild[];
  navigationMenuItemsWithHidden: NavigationMenuTabChild[];
  isBuiltInSectionAvailable: (builtInSectionKey: string) => boolean;
}) => {
  const isTabShown = visibleNavigationMenuItems.some(({ id }) => id === tabId);
  const navigationMenuItems = isTabShown
    ? visibleNavigationMenuItems
    : navigationMenuItemsWithHidden;

  const firstAvailableChild = navigationMenuItems
    .filter(
      (item) =>
        item.parentId === tabId &&
        (!isDefined(item.builtInSectionKey) ||
          isBuiltInSectionAvailable(item.builtInSectionKey)),
    )
    .toSorted((itemA, itemB) => itemA.position - itemB.position)
    .at(0);

  return (
    isDefined(firstAvailableChild?.builtInSectionKey) &&
    AI_CHAT_BUILT_IN_SECTION_KEYS.some(
      (key) => key === firstAvailableChild.builtInSectionKey,
    )
  );
};
