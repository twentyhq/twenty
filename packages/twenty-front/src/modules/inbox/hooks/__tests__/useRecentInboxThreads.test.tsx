import { act, renderHook } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode, useEffect } from 'react';

import { aiChatThreadParticipantsState } from '@/ai-chat/threads/states/aiChatThreadParticipantsState';
import { aiChatThreadRecordFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadRecordFamilySelector';
import { type LoadedAiChatThread } from '@/ai-chat/threads/types/LoadedAiChatThread';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { useRecentInboxThreads } from '@/inbox/hooks/useRecentInboxThreads';
import { mockedWorkspaceMemberData } from '~/testing/mock-data/users';

const MEMBER_ID = mockedWorkspaceMemberData.id;
const LAST_ACTIVITY_AT = '2026-11-02T10:00:00.000Z';

let mockRecords: LoadedAiChatThread[] = [];

jest.mock('@/object-record/hooks/useFindManyRecords', () => ({
  useFindManyRecords: ({
    onCompleted,
  }: {
    onCompleted: (records: LoadedAiChatThread[]) => void;
  }) => {
    useEffect(() => onCompleted(mockRecords), [onCompleted]);

    return {
      records: mockRecords,
      loading: false,
      objectMetadataItem: { id: 'threads' },
      queryIdentifier: 'threads',
      refetch: jest.fn(),
    };
  },
}));

const refreshAiChatThreadPermissions = jest.fn();

jest.mock('@/ai-chat/threads/hooks/useRefreshAiChatThreadPermissions', () => ({
  useRefreshAiChatThreadPermissions: () => ({
    refreshAiChatThreadPermissions,
  }),
}));

const buildParticipant = ({
  threadId,
  workspaceMemberId,
  lastReadAt,
}: {
  threadId: string;
  workspaceMemberId: string;
  lastReadAt: string | null;
}) => ({
  __typename: 'InboxThreadParticipant',
  id: `${threadId}-${workspaceMemberId}`,
  threadId,
  workspaceMemberId,
  lastReadAt,
  archivedAt: null,
  snoozedUntil: null,
  isSubscribed: true,
  lastMentionedAt: null,
  mentionsResolvedAt: null,
  updatedAt: LAST_ACTIVITY_AT,
});

const buildThread = ({
  id,
  channelId = null,
  participants,
}: {
  id: string;
  channelId?: string | null;
  participants: ReturnType<typeof buildParticipant>[];
}): LoadedAiChatThread => ({
  __typename: 'InboxThread',
  id,
  title: id,
  channelId,
  deletedAt: null,
  createdAt: LAST_ACTIVITY_AT,
  updatedAt: LAST_ACTIVITY_AT,
  lastActivityAt: LAST_ACTIVITY_AT,
  participants,
});

const renderRecentThreads = () => {
  const store = createStore();

  store.set(currentWorkspaceMemberState.atom, mockedWorkspaceMemberData);

  const { result } = renderHook(() => useRecentInboxThreads(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <JotaiProvider store={store}>{children}</JotaiProvider>
    ),
  });

  return { store, result };
};

describe('useRecentInboxThreads', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRecords = [
      buildThread({
        id: 'unread',
        participants: [
          buildParticipant({
            threadId: 'unread',
            workspaceMemberId: MEMBER_ID,
            lastReadAt: null,
          }),
        ],
      }),
      buildThread({
        id: 'followed-channel-thread',
        channelId: 'channel',
        participants: [
          buildParticipant({
            threadId: 'followed-channel-thread',
            workspaceMemberId: MEMBER_ID,
            lastReadAt: LAST_ACTIVITY_AT,
          }),
        ],
      }),
      buildThread({
        id: 'unfollowed-channel-thread',
        channelId: 'channel',
        participants: [
          buildParticipant({
            threadId: 'unfollowed-channel-thread',
            workspaceMemberId: 'other-member',
            lastReadAt: null,
          }),
        ],
      }),
    ];
  });

  it('stores what the query loads and lists threads by the member’s own inbox state', () => {
    const { store, result } = renderRecentThreads();

    expect(result.current.threads).toMatchObject([
      { id: 'unread', isUnread: true },
      { id: 'followed-channel-thread', isUnread: false },
    ]);
    expect(
      store.get(aiChatThreadRecordFamilySelector.selectorFamily('unread')),
    ).toMatchObject({ id: 'unread', lastActivityAt: LAST_ACTIVITY_AT });
    expect(store.get(aiChatThreadParticipantsState.atom).isLoaded).toBe(true);
    expect(refreshAiChatThreadPermissions).toHaveBeenCalledWith([
      'unread',
      'followed-channel-thread',
      'unfollowed-channel-thread',
    ]);
  });

  it('shows a thread as read as soon as the member state says so, before the query catches up', () => {
    const { store, result } = renderRecentThreads();

    act(() => {
      store.set(aiChatThreadParticipantsState.atom, (participants) => ({
        ...participants,
        rowsByThreadId: {
          ...participants.rowsByThreadId,
          unread: {
            ...participants.rowsByThreadId.unread,
            lastReadAt: LAST_ACTIVITY_AT,
          },
        },
      }));
    });

    expect(result.current.threads[0]).toMatchObject({
      id: 'unread',
      isUnread: false,
    });
  });
});
