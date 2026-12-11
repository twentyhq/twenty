import {
  INBOX_ATTENTION_LEVEL,
  type InboxAttentionLevel,
} from 'twenty-shared/ai';
import { type BuiltInSectionKey } from 'twenty-shared/types';
import { isBuiltInSectionKey } from 'twenty-shared/utils';

import { useInboxAttention } from '@/inbox/hooks/useInboxAttention';
import { AI_CHAT_BUILT_IN_SECTION_KEYS } from '@/navigation-menu-item/common/constants/AiChatBuiltInSectionKeys';
import { useNavigationMenuItemsData } from '@/navigation-menu-item/display/hooks/useNavigationMenuItemsData';

export const useNavigationMenuChatAttention = () => {
  const { total } = useInboxAttention();
  const { workspaceNavigationMenuItems } = useNavigationMenuItemsData();

  const hasInboxSection = workspaceNavigationMenuItems.some(
    ({ builtInSectionKey }) => builtInSectionKey === 'aiChatInbox',
  );
  const attentionSectionKeys: BuiltInSectionKey[] = hasInboxSection
    ? ['aiChatInbox']
    : AI_CHAT_BUILT_IN_SECTION_KEYS;
  const tabIdsWithAttentionSection = new Set(
    workspaceNavigationMenuItems.flatMap((item) =>
      isBuiltInSectionKey(item.builtInSectionKey) &&
      attentionSectionKeys.includes(item.builtInSectionKey)
        ? [item.parentId ?? null]
        : [],
    ),
  );

  return {
    inboxAttention: total,
    hasRedChatAttention: total.level === INBOX_ATTENTION_LEVEL.RED,
    getTabChatAttentionLevel: (tabId: string | null): InboxAttentionLevel =>
      tabIdsWithAttentionSection.has(tabId)
        ? total.level
        : INBOX_ATTENTION_LEVEL.NONE,
  };
};
