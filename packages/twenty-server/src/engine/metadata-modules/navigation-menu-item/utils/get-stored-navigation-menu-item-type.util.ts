import { NavigationMenuItemType } from 'twenty-shared/types';

export const getStoredNavigationMenuItemType = (
  type: NavigationMenuItemType,
) =>
  type === NavigationMenuItemType.INBOX_CHANNEL
    ? NavigationMenuItemType.AGENT_CHAT_CHANNEL
    : type;
