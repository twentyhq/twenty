import { STANDARD_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIERS } from 'twenty-shared/metadata';

import { type NavigationMenuItem } from '~/generated-metadata/graphql';

export const isChatsNavigationMenuTab = (
  navigationMenuItem: Partial<Pick<NavigationMenuItem, 'universalIdentifier'>>,
) =>
  navigationMenuItem.universalIdentifier ===
  STANDARD_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIERS.chatsTab
    .universalIdentifier;
