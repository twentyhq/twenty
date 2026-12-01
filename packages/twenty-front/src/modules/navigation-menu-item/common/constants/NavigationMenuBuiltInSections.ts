import { msg } from '@lingui/core/macro';
import {
  IconHash,
  IconHeart,
  IconHistory,
  IconInbox,
  IconLego,
  IconMessageCircle,
  IconMessageHeart,
  IconSettings,
} from 'twenty-ui/icon';

import { INBOX_CHANNELS_NAVIGATION_SECTION_ID } from '@/inbox/constants/InboxChannelsNavigationSectionId';
import { INBOX_DIRECT_MESSAGES_NAVIGATION_SECTION_ID } from '@/inbox/constants/InboxDirectMessagesNavigationSectionId';
import { INBOX_FAVORITES_NAVIGATION_SECTION_ID } from '@/inbox/constants/InboxFavoritesNavigationSectionId';
import { INBOX_RECENTS_NAVIGATION_SECTION_ID } from '@/inbox/constants/InboxRecentsNavigationSectionId';
import { INBOX_TRIAGE_NAVIGATION_SECTION_ID } from '@/inbox/constants/InboxTriageNavigationSectionId';
import { AI_AGENTS_NAVIGATION_SECTION_ID } from '@/navigation-menu-item/common/constants/AiAgentsNavigationSectionId';
import { SETTINGS_NAVIGATION_SECTION_ID } from '@/navigation-menu-item/common/constants/SettingsNavigationSectionId';
import { FAVORITES_NAVIGATION_SECTION_ID } from '@/navigation-menu-item/display/sections/favorites/constants/FavoritesNavigationSectionId';
import {
  FeatureFlagKey,
  PermissionFlagType,
} from '~/generated-metadata/graphql';

export const NAVIGATION_MENU_BUILT_IN_SECTIONS = [
  {
    key: 'favorites',
    navigationSectionId: FAVORITES_NAVIGATION_SECTION_ID,
    label: msg`Favorites`,
    Icon: IconHeart,
    color: 'red',
    isAi: false,
  },
  {
    key: 'aiChatInbox',
    navigationSectionId: INBOX_TRIAGE_NAVIGATION_SECTION_ID,
    label: msg`Inbox`,
    Icon: IconInbox,
    color: 'blue',
    isAi: true,
    requiredPermissionFlag: PermissionFlagType.AI,
    requiredFeatureFlags: [FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED],
  },
  {
    key: 'aiChatFavorites',
    navigationSectionId: INBOX_FAVORITES_NAVIGATION_SECTION_ID,
    label: msg`Favorite chats`,
    Icon: IconMessageHeart,
    color: 'pink',
    isAi: true,
    requiredPermissionFlag: PermissionFlagType.AI,
  },
  {
    key: 'aiChatChannels',
    navigationSectionId: INBOX_CHANNELS_NAVIGATION_SECTION_ID,
    label: msg`Channels`,
    Icon: IconHash,
    color: 'green',
    isAi: true,
    requiredPermissionFlag: PermissionFlagType.AI,
    requiredFeatureFlags: [FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED],
  },
  {
    key: 'aiChatDirectMessages',
    navigationSectionId: INBOX_DIRECT_MESSAGES_NAVIGATION_SECTION_ID,
    label: msg`Direct messages`,
    Icon: IconMessageCircle,
    color: 'turquoise',
    isAi: true,
    requiredPermissionFlag: PermissionFlagType.AI,
    requiredFeatureFlags: [
      FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
      FeatureFlagKey.IS_AGENT_CHAT_DIRECT_MESSAGE_IDENTITY_ENABLED,
    ],
  },
  {
    key: 'aiChatRecents',
    navigationSectionId: INBOX_RECENTS_NAVIGATION_SECTION_ID,
    label: msg`Recent chats`,
    Icon: IconHistory,
    color: 'orange',
    isAi: true,
    requiredPermissionFlag: PermissionFlagType.AI,
    defaultVisibleItemLimit: 5,
  },
  {
    key: 'aiAgents',
    navigationSectionId: AI_AGENTS_NAVIGATION_SECTION_ID,
    label: msg`Agents`,
    Icon: IconLego,
    color: 'purple',
    isAi: false,
    requiredPermissionFlag: PermissionFlagType.AI,
  },
  {
    key: 'settings',
    navigationSectionId: SETTINGS_NAVIGATION_SECTION_ID,
    label: msg`Settings`,
    Icon: IconSettings,
    color: 'gray',
    isAi: false,
  },
] as const;
