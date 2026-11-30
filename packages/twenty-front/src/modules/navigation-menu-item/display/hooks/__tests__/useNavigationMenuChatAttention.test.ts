import { renderHook } from '@testing-library/react';
import { NavigationMenuItemType } from 'twenty-shared/types';

import { useInboxOpenThreadsSummary } from '@/inbox/hooks/useInboxOpenThreadsSummary';
import { useNavigationMenuChatAttention } from '@/navigation-menu-item/display/hooks/useNavigationMenuChatAttention';
import { useNavigationMenuItemsData } from '@/navigation-menu-item/display/hooks/useNavigationMenuItemsData';
import {
  FeatureFlagKey,
  type NavigationMenuItem,
} from '~/generated-metadata/graphql';

let mockIsAiChatInboxEnabled = true;
let mockIsCustomizableSidebarEnabled = true;

jest.mock('@/inbox/hooks/useInboxOpenThreadsSummary');
jest.mock('@/navigation-menu-item/display/hooks/useNavigationMenuItemsData');
jest.mock('@/workspace/hooks/useIsFeatureEnabled', () => ({
  useIsFeatureEnabled: (featureFlagKey: FeatureFlagKey) =>
    featureFlagKey === FeatureFlagKey.IS_CUSTOMIZABLE_SIDEBAR_ENABLED
      ? mockIsCustomizableSidebarEnabled
      : mockIsAiChatInboxEnabled,
}));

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

const mockSummary = (
  summary: Partial<ReturnType<typeof useInboxOpenThreadsSummary>>,
) =>
  jest.mocked(useInboxOpenThreadsSummary).mockReturnValue({
    isOpenThreadsSummaryLoaded: true,
    openThreadCount: 0,
    unreadOpenThreadCount: 0,
    unreadTriageThreadCount: 0,
    needsInputThreadCount: 0,
    mentionThreadCount: 0,
    assignedToMeThreadCount: 0,
    assignedThreadCount: 0,
    unassignedThreadCount: 0,
    hasUnreadOpenThread: false,
    hasUnreadMentionThread: false,
    hasUnreadAssignedThread: false,
    hasUnreadNeedsInputThread: false,
    hasUnreadDirectMessageThread: false,
    ...summary,
  });

describe('useNavigationMenuChatAttention', () => {
  beforeEach(() => {
    mockIsAiChatInboxEnabled = true;
    mockIsCustomizableSidebarEnabled = true;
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

  it('flags only tabs holding the Inbox section while a chat needs you', () => {
    mockSummary({ hasUnreadNeedsInputThread: true, unreadOpenThreadCount: 1 });

    const { result } = renderHook(() => useNavigationMenuChatAttention());

    expect(result.current.chatAttention).toBe('needs-you');
    expect(result.current.getTabChatAttention('inbox-tab')).toBe('needs-you');
    expect(result.current.getTabChatAttention('chats-tab')).toBeNull();
    expect(result.current.getTabChatAttention('sales-tab')).toBeNull();
    expect(result.current.getTabChatAttention(null)).toBe('needs-you');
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
    mockSummary({ hasUnreadNeedsInputThread: true, unreadOpenThreadCount: 1 });

    const { result } = renderHook(() => useNavigationMenuChatAttention());

    expect(result.current.getTabChatAttention('chats-tab')).toBe('needs-you');
    expect(result.current.getTabChatAttention(null)).toBeNull();
  });

  it('reports a chat needing you on the page even when no tab holds a chat section', () => {
    jest.mocked(useNavigationMenuItemsData).mockReturnValue({
      navigationMenuItems: [],
      workspaceNavigationMenuItems: [],
      currentWorkspaceMemberId: undefined,
      currentUserWorkspaceId: undefined,
    });
    mockSummary({ hasUnreadNeedsInputThread: true, unreadOpenThreadCount: 1 });

    const { result } = renderHook(() => useNavigationMenuChatAttention());

    expect(result.current.pageChatAttention).toBe('needs-you');
    expect(result.current.getTabChatAttention(null)).toBeNull();
  });

  it('flags nothing for a chat waiting on input once it is read', () => {
    mockSummary({ needsInputThreadCount: 1 });

    const { result } = renderHook(() => useNavigationMenuChatAttention());

    expect(result.current.chatAttention).toBeNull();
  });

  it.each([
    ['an unread mention', { hasUnreadMentionThread: true }],
    ['an unread assignment', { hasUnreadAssignedThread: true }],
    ['an unread direct message', { hasUnreadDirectMessageThread: true }],
  ])('flags %s as needing you', (_, summary) => {
    mockSummary({ ...summary, unreadOpenThreadCount: 1 });

    const { result } = renderHook(() => useNavigationMenuChatAttention());

    expect(result.current.getTabChatAttention('inbox-tab')).toBe('needs-you');
    expect(result.current.pageChatAttention).toBe('needs-you');
  });

  it('flags any other unread chat as unread', () => {
    mockSummary({ hasUnreadOpenThread: true, unreadOpenThreadCount: 1 });

    const { result } = renderHook(() => useNavigationMenuChatAttention());

    expect(result.current.getTabChatAttention('inbox-tab')).toBe('unread');
    expect(result.current.pageChatAttention).toBe('unread');
  });

  it('flags nothing once every chat is read', () => {
    mockSummary({});

    const { result } = renderHook(() => useNavigationMenuChatAttention());

    expect(result.current.chatAttention).toBeNull();
  });

  it('flags nothing while the inbox is off', () => {
    mockIsAiChatInboxEnabled = false;
    mockSummary({ hasUnreadNeedsInputThread: true, unreadOpenThreadCount: 1 });

    const { result } = renderHook(() => useNavigationMenuChatAttention());

    expect(result.current.chatAttention).toBeNull();
  });

  it('flags no tab while the customizable sidebar is off', () => {
    mockIsCustomizableSidebarEnabled = false;
    mockSummary({ hasUnreadNeedsInputThread: true, unreadOpenThreadCount: 1 });

    const { result } = renderHook(() => useNavigationMenuChatAttention());

    expect(result.current.chatAttention).toBe('needs-you');
    expect(result.current.pageChatAttention).toBeNull();
    expect(result.current.getTabChatAttention(null)).toBeNull();
  });
});
