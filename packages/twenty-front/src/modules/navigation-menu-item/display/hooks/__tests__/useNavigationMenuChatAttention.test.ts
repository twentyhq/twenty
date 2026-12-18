import { renderHook } from '@testing-library/react';
import { NavigationMenuItemType } from 'twenty-shared/types';

import { useInboxAttention } from '@/inbox/hooks/useInboxAttention';
import { type InboxAttentionCount } from '@/inbox/types/InboxAttentionCount';
import { useNavigationMenuChatAttention } from '@/navigation-menu-item/display/hooks/useNavigationMenuChatAttention';
import { useNavigationMenuItemsData } from '@/navigation-menu-item/display/hooks/useNavigationMenuItemsData';
import {
  InboxAttentionLevel,
  type NavigationMenuItem,
} from '~/generated-metadata/graphql';

jest.mock('@/inbox/hooks/useInboxAttention');
jest.mock('@/navigation-menu-item/display/hooks/useNavigationMenuItemsData');

const buildSection = ({
  id,
  parentId,
  builtInSectionKey,
}: {
  id: string;
  parentId: string | null;
  builtInSectionKey: string | null;
}): NavigationMenuItem => ({
  id,
  type: NavigationMenuItemType.SECTION,
  parentId,
  builtInSectionKey,
  position: 0,
  isActive: true,
  createdAt: '2026-01-01',
  updatedAt: '2026-01-01',
});

const mockInboxAttention = (total: InboxAttentionCount) =>
  jest.mocked(useInboxAttention).mockReturnValue({
    total,
    triage: total,
    triageCounts: {
      openCount: 0,
      needsInputCount: 0,
      mentionedCount: 0,
      assignedToMeCount: 0,
      assignedCount: 0,
      unassignedCount: 0,
    },
    channels: [],
    directMessages: [],
    getChannelAttention: () => ({ count: 0, level: InboxAttentionLevel.NONE }),
    getDirectMessageAttentionLevel: () => InboxAttentionLevel.NONE,
    getThreadAttentionLevel: () => InboxAttentionLevel.NONE,
    isInboxAttentionLoaded: true,
  });

describe('useNavigationMenuChatAttention', () => {
  beforeEach(() => {
    jest.mocked(useNavigationMenuItemsData).mockReturnValue({
      navigationMenuItems: [],
      workspaceNavigationMenuItems: [
        buildSection({
          id: 'channels-section',
          parentId: 'chats-tab',
          builtInSectionKey: 'aiChatChannels',
        }),
        buildSection({
          id: 'home-inbox-section',
          parentId: null,
          builtInSectionKey: 'aiChatInbox',
        }),
        buildSection({
          id: 'tab-inbox-section',
          parentId: 'inbox-tab',
          builtInSectionKey: 'aiChatInbox',
        }),
        buildSection({
          id: 'sales-section',
          parentId: 'sales-tab',
          builtInSectionKey: null,
        }),
      ],
      currentWorkspaceMemberId: undefined,
      currentUserWorkspaceId: undefined,
    });
  });

  it('flags only tabs holding the Inbox section with the inbox level', () => {
    mockInboxAttention({ count: 2, level: InboxAttentionLevel.GRAY });

    const { result } = renderHook(() => useNavigationMenuChatAttention());

    expect(result.current.getTabChatAttentionLevel('inbox-tab')).toBe('GRAY');
    expect(result.current.getTabChatAttentionLevel('chats-tab')).toBe('NONE');
    expect(result.current.getTabChatAttentionLevel('sales-tab')).toBe('NONE');
    expect(result.current.getTabChatAttentionLevel(null)).toBe('GRAY');
  });

  it('falls back to tabs holding any chat section when no Inbox section exists', () => {
    jest.mocked(useNavigationMenuItemsData).mockReturnValue({
      navigationMenuItems: [],
      workspaceNavigationMenuItems: [
        buildSection({
          id: 'channels-section',
          parentId: 'chats-tab',
          builtInSectionKey: 'aiChatChannels',
        }),
      ],
      currentWorkspaceMemberId: undefined,
      currentUserWorkspaceId: undefined,
    });
    mockInboxAttention({ count: 1, level: InboxAttentionLevel.RED });

    const { result } = renderHook(() => useNavigationMenuChatAttention());

    expect(result.current.getTabChatAttentionLevel('chats-tab')).toBe('RED');
    expect(result.current.getTabChatAttentionLevel(null)).toBe('NONE');
  });

  it('reports red attention even when no tab holds a chat section', () => {
    jest.mocked(useNavigationMenuItemsData).mockReturnValue({
      navigationMenuItems: [],
      workspaceNavigationMenuItems: [],
      currentWorkspaceMemberId: undefined,
      currentUserWorkspaceId: undefined,
    });
    mockInboxAttention({ count: 1, level: InboxAttentionLevel.RED });

    const { result } = renderHook(() => useNavigationMenuChatAttention());

    expect(result.current.hasRedChatAttention).toBe(true);
    expect(result.current.getTabChatAttentionLevel(null)).toBe('NONE');
  });

  it('does not report gray attention as red', () => {
    mockInboxAttention({ count: 3, level: InboxAttentionLevel.GRAY });

    const { result } = renderHook(() => useNavigationMenuChatAttention());

    expect(result.current.hasRedChatAttention).toBe(false);
  });
});
