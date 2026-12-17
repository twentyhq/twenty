import {
  type CreateNavigationMenuItemInput,
  NavigationMenuItemType,
} from '~/generated-metadata/graphql';

export const toLegacyNavigationMenuItemInput = ({
  inboxChannelId,
  ...input
}: CreateNavigationMenuItemInput): CreateNavigationMenuItemInput => ({
  ...input,
  type:
    input.type === NavigationMenuItemType.INBOX_CHANNEL
      ? NavigationMenuItemType.AGENT_CHAT_CHANNEL
      : input.type,
  agentChatChannelId: inboxChannelId ?? input.agentChatChannelId,
});
