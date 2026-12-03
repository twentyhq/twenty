import { NavigationMenuItemType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type NavigationMenuItem } from '~/generated-metadata/graphql';

const AI_CHAT_SECTION_KEYS = ['aiChatFavorites', 'aiChatRecents'];

export const isAiChatNavigationMenuTab = ({
  tabId,
  navigationMenuItems,
  isBuiltInSectionAvailable,
}: {
  tabId: string;
  navigationMenuItems: Pick<
    NavigationMenuItem,
    'parentId' | 'type' | 'position' | 'builtInSectionKey'
  >[];
  isBuiltInSectionAvailable: (builtInSectionKey: string) => boolean;
}) => {
  const firstAvailableSection = navigationMenuItems
    .filter(
      (item) =>
        item.parentId === tabId &&
        item.type === NavigationMenuItemType.SECTION &&
        (!isDefined(item.builtInSectionKey) ||
          isBuiltInSectionAvailable(item.builtInSectionKey)),
    )
    .toSorted((sectionA, sectionB) => sectionA.position - sectionB.position)
    .at(0);

  return (
    isDefined(firstAvailableSection?.builtInSectionKey) &&
    AI_CHAT_SECTION_KEYS.includes(firstAvailableSection.builtInSectionKey)
  );
};
