import { isDefined } from 'twenty-shared/utils';

import { AI_CHAT_BUILT_IN_SECTION_KEYS } from '@/navigation-menu-item/common/constants/AiChatBuiltInSectionKeys';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';

export const isAiChatNavigationMenuTab = ({
  tabId,
  navigationMenuItems,
  isBuiltInSectionAvailable,
}: {
  tabId: string;
  navigationMenuItems: Pick<
    NavigationMenuItem,
    'parentId' | 'position' | 'builtInSectionKey'
  >[];
  isBuiltInSectionAvailable: (builtInSectionKey: string) => boolean;
}) => {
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
