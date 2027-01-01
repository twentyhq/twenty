import { msg } from '@lingui/core/macro';
import {
  IconHash,
  IconHeart,
  IconHistory,
  IconInbox,
  IconLego,
  IconMessageCircle,
} from 'twenty-ui/icon';

import { INBOX_CHANNELS_NAVIGATION_SECTION_ID } from '@/inbox/constants/InboxChannelsNavigationSectionId';
import { INBOX_DIRECT_MESSAGES_COLLAPSED_MAX_COUNT } from '@/inbox/constants/InboxDirectMessagesCollapsedMaxCount';
import { INBOX_DIRECT_MESSAGES_NAVIGATION_SECTION_ID } from '@/inbox/constants/InboxDirectMessagesNavigationSectionId';
import { INBOX_LABEL } from '@/inbox/constants/InboxLabel';
import { INBOX_RECENTS_NAVIGATION_SECTION_ID } from '@/inbox/constants/InboxRecentsNavigationSectionId';
import { INBOX_TRIAGE_NAVIGATION_SECTION_ID } from '@/inbox/constants/InboxTriageNavigationSectionId';
import { AI_AGENTS_NAVIGATION_SECTION_ID } from '@/navigation-menu-item/common/constants/AiAgentsNavigationSectionId';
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
    label: INBOX_LABEL,
    Icon: IconInbox,
    color: 'blue',
    isAi: true,
    requiredPermissionFlag: PermissionFlagType.AI,
    requiredFeatureFlags: [FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED],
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
    requiredFeatureFlags: [FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED],
    defaultVisibleItemLimit: INBOX_DIRECT_MESSAGES_COLLAPSED_MAX_COUNT,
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
] as const;
