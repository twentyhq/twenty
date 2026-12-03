import { isNonEmptyString } from '@sniptt/guards';

import { NAVIGATION_MENU_TAB_ICON_DEFAULT } from '@/navigation-menu-item/common/constants/NavigationMenuTabIconDefault';
import { isChatsNavigationMenuTab } from '@/navigation-menu-item/common/utils/isChatsNavigationMenuTab';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';

const CHATS_TAB_DEFAULT_ICON_KEY = 'IconMessage';
const AI_TAB_ICON_KEY = 'IconMessageCircle';

export const getNavigationMenuTabDisplayKeys = ({
  tab,
  isAiChatInboxEnabled,
  aiTabLabel,
  chatsTabDefaultNames,
}: {
  tab: Pick<NavigationMenuItem, 'name' | 'icon'> &
    Partial<Pick<NavigationMenuItem, 'universalIdentifier'>>;
  isAiChatInboxEnabled: boolean;
  aiTabLabel: string;
  chatsTabDefaultNames: string[];
}): { name: string | null | undefined; iconKey: string } => {
  const iconKey = tab.icon ?? NAVIGATION_MENU_TAB_ICON_DEFAULT;

  if (isAiChatInboxEnabled || !isChatsNavigationMenuTab(tab)) {
    return { name: tab.name, iconKey };
  }

  return {
    name:
      isNonEmptyString(tab.name) && chatsTabDefaultNames.includes(tab.name)
        ? aiTabLabel
        : tab.name,
    iconKey: iconKey === CHATS_TAB_DEFAULT_ICON_KEY ? AI_TAB_ICON_KEY : iconKey,
  };
};
