import { registerEnumType } from '@nestjs/graphql';

import { NavigationMenuItemType } from 'twenty-shared/types';

export const NAVIGATION_MENU_ITEM_GRAPHQL_TYPE = {
  ...NavigationMenuItemType,
  INBOX_CHANNEL: 'INBOX_CHANNEL',
} as const;

registerEnumType(NAVIGATION_MENU_ITEM_GRAPHQL_TYPE, {
  name: 'NavigationMenuItemType',
});
