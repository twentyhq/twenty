import { msg } from '@lingui/core/macro';
import { isUndefined } from '@sniptt/guards';

import { type CreateNavigationMenuItemInput } from 'src/engine/metadata-modules/navigation-menu-item/dtos/create-navigation-menu-item.input';
import {
  NavigationMenuItemException,
  NavigationMenuItemExceptionCode,
} from 'src/engine/metadata-modules/navigation-menu-item/navigation-menu-item.exception';

export const resolveNavigationMenuItemInboxChannelIdOrThrow = ({
  inboxChannelId,
  agentChatChannelId,
}: Pick<
  CreateNavigationMenuItemInput,
  'inboxChannelId' | 'agentChatChannelId'
>): string | null => {
  if (
    !isUndefined(inboxChannelId) &&
    !isUndefined(agentChatChannelId) &&
    inboxChannelId !== agentChatChannelId
  ) {
    throw new NavigationMenuItemException(
      'inboxChannelId and agentChatChannelId must match',
      NavigationMenuItemExceptionCode.INVALID_NAVIGATION_MENU_ITEM_INPUT,
      {
        userFriendlyMessage: msg`inboxChannelId and agentChatChannelId must match.`,
      },
    );
  }

  return inboxChannelId ?? agentChatChannelId ?? null;
};
