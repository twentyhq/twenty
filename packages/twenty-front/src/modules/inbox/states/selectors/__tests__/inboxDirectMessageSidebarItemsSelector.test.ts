import { createStore } from 'jotai';
import { AgentChatThreadConversationType } from 'twenty-shared/ai';

import { aiChatThreadParticipantsState } from '@/ai-chat/threads/states/aiChatThreadParticipantsState';
import { inboxDirectMessageUnreadMessageCountsState } from '@/inbox/states/inboxDirectMessageUnreadMessageCountsState';
import { inboxDirectMessageSidebarItemsSelector } from '@/inbox/states/selectors/inboxDirectMessageSidebarItemsSelector';
import { setInboxThreadList } from '@/inbox/testing/setInboxThreadList';
import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { mockedWorkspaceMemberData } from '~/testing/mock-data/users';

const CURRENT_MEMBER_ID = mockedWorkspaceMemberData.id;
const PEER_MEMBER_ID = 'peer-member';
const FORMER_MEMBER_ID = 'former-member';

const buildThread = ({
  id,
  lastActivityAt,
  conversationType,
  peerWorkspaceMemberId = null,
  deletedAt = null,
}: {
  id: string;
  lastActivityAt: string;
  conversationType: AgentChatThreadConversationType;
  peerWorkspaceMemberId?: string | null;
  deletedAt?: string | null;
}): AiChatThreadRecord => ({
  __typename: 'AgentChatThread',
  id,
  title: id,
  conversationType,
  directMessageFirstWorkspaceMemberId: CURRENT_MEMBER_ID,
  directMessageSecondWorkspaceMemberId: peerWorkspaceMemberId,
  deletedAt,
  channelId: null,
  createdAt: lastActivityAt,
  updatedAt: lastActivityAt,
  lastActivityAt,
});

const setUpStore = (threads: AiChatThreadRecord[]) => {
  const store = createStore();

  setInboxThreadList(store, threads);
  store.set(currentWorkspaceMemberState.atom, mockedWorkspaceMemberData);
  store.set(currentWorkspaceMembersState.atom, [
    mockedWorkspaceMemberData,
    {
      ...mockedWorkspaceMemberData,
      id: PEER_MEMBER_ID,
      name: { firstName: 'Alice', lastName: 'Example' },
      userEmail: 'alice@example.com',
    },
  ]);

  return store;
};

describe('inboxDirectMessageSidebarItemsSelector', () => {
  it('lists open direct messages, newest first, with the other member', () => {
    const store = setUpStore([
      buildThread({
        id: 'older-dm',
        lastActivityAt: '2026-11-01T10:00:00.000Z',
        conversationType: AgentChatThreadConversationType.DIRECT_MESSAGE,
        peerWorkspaceMemberId: PEER_MEMBER_ID,
      }),
      buildThread({
        id: 'chat',
        lastActivityAt: '2026-11-03T10:00:00.000Z',
        conversationType: AgentChatThreadConversationType.STANDARD,
      }),
      buildThread({
        id: 'deleted-dm',
        lastActivityAt: '2026-11-04T10:00:00.000Z',
        conversationType: AgentChatThreadConversationType.DIRECT_MESSAGE,
        peerWorkspaceMemberId: PEER_MEMBER_ID,
        deletedAt: '2026-11-05T10:00:00.000Z',
      }),
      buildThread({
        id: 'former-member-dm',
        lastActivityAt: '2026-11-02T10:00:00.000Z',
        conversationType: AgentChatThreadConversationType.DIRECT_MESSAGE,
        peerWorkspaceMemberId: FORMER_MEMBER_ID,
      }),
    ]);

    expect(store.get(inboxDirectMessageSidebarItemsSelector.atom)).toEqual([
      {
        threadId: 'former-member-dm',
        peer: null,
        isUnread: false,
        unreadMessageCount: 0,
      },
      {
        threadId: 'older-dm',
        peer: {
          workspaceMemberId: PEER_MEMBER_ID,
          name: 'Alice Example',
          avatarUrl: mockedWorkspaceMemberData.avatarUrl,
          email: 'alice@example.com',
        },
        isUnread: false,
        unreadMessageCount: 0,
      },
    ]);
  });

  it('shows the unread message count only while the direct message is unread', () => {
    const buildParticipant = ({
      threadId,
      lastReadAt,
    }: {
      threadId: string;
      lastReadAt: string;
    }) => ({
      __typename: 'AgentChatThreadParticipant' as const,
      id: `${threadId}-participant`,
      threadId,
      lastReadAt,
      archivedAt: null,
      snoozedUntil: null,
      isSubscribed: true,
      lastMentionedAt: null,
      mentionsResolvedAt: null,
      updatedAt: lastReadAt,
    });
    const store = setUpStore([
      buildThread({
        id: 'unread-dm',
        lastActivityAt: '2026-11-02T10:00:00.000Z',
        conversationType: AgentChatThreadConversationType.DIRECT_MESSAGE,
        peerWorkspaceMemberId: PEER_MEMBER_ID,
      }),
      buildThread({
        id: 'read-dm',
        lastActivityAt: '2026-11-01T10:00:00.000Z',
        conversationType: AgentChatThreadConversationType.DIRECT_MESSAGE,
        peerWorkspaceMemberId: PEER_MEMBER_ID,
      }),
    ]);
    store.set(aiChatThreadParticipantsState.atom, {
      isLoaded: true,
      rowsByThreadId: {
        'unread-dm': buildParticipant({
          threadId: 'unread-dm',
          lastReadAt: '2026-11-01T10:00:00.000Z',
        }),
        'read-dm': buildParticipant({
          threadId: 'read-dm',
          lastReadAt: '2026-11-01T10:00:00.000Z',
        }),
      },
    });
    store.set(inboxDirectMessageUnreadMessageCountsState.atom, {
      'unread-dm': 3,
      'read-dm': 2,
    });

    expect(
      store
        .get(inboxDirectMessageSidebarItemsSelector.atom)
        .map(({ threadId, isUnread, unreadMessageCount }) => ({
          threadId,
          isUnread,
          unreadMessageCount,
        })),
    ).toEqual([
      { threadId: 'unread-dm', isUnread: true, unreadMessageCount: 3 },
      { threadId: 'read-dm', isUnread: false, unreadMessageCount: 0 },
    ]);
  });
});
