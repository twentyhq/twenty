import { act, renderHook } from '@testing-library/react';
import { atom, createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';

import { useLoadAiChatThread } from '@/ai-chat/threads/hooks/useLoadAiChatThread';
import { useLoadInboxThreadList } from '@/inbox/hooks/useLoadInboxThreadList';
import { inboxRecentThreadIdsState } from '@/inbox/states/inboxRecentThreadIdsState';
import { aiChatThreadParticipantsState } from '@/ai-chat/threads/states/aiChatThreadParticipantsState';
import { inboxRecentThreadsSelector } from '@/inbox/states/selectors/inboxRecentThreadsSelector';
import { aiChatThreadRecordFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadRecordFamilySelector';
import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { PermissionFlagType } from '~/generated-metadata/graphql';

const queryMock = jest.fn();
const mockApolloCoreClient = { query: queryMock };

jest.mock('@/object-metadata/hooks/useApolloCoreClient', () => ({
  useApolloCoreClient: () => mockApolloCoreClient,
}));

const chatObjectMetadataItemAtom = atom<unknown>({
  id: 'chat-object',
  nameSingular: 'inboxThread',
  namePlural: 'inboxThreads',
  fields: [{ name: 'title' }, { name: 'lastActivityAt' }],
  readableFields: [{ name: 'title' }],
});

jest.mock('@/object-metadata/states/objectMetadataItemFamilySelector', () => ({
  objectMetadataItemFamilySelector: {
    type: 'FamilySelector',
    selectorFamily: () => chatObjectMetadataItemAtom,
  },
}));

jest.mock('@/object-record/utils/generateFindManyRecordsQuery', () => ({
  generateFindManyRecordsQuery: () => ({
    query: 'find-many-inbox-threads',
    variables: {},
  }),
}));

const refreshAiChatThreadPermissions = jest.fn();

jest.mock('@/ai-chat/threads/hooks/useRefreshAiChatThreadPermissions', () => ({
  useRefreshAiChatThreadPermissions: () => ({
    refreshAiChatThreadPermissions,
  }),
}));

const buildThread = (id: string, title: string): AiChatThreadRecord => ({
  __typename: 'InboxThread',
  id,
  title,
  deletedAt: null,
  createdAt: '2026-09-07T00:00:00.000Z',
  updatedAt: '2026-09-07T00:00:00.000Z',
});

const buildPage = (threads: AiChatThreadRecord[]) => ({
  data: {
    inboxThreads: {
      edges: threads.map((thread) => ({ node: thread, cursor: thread.id })),
      pageInfo: {
        hasNextPage: false,
        hasPreviousPage: false,
        startCursor: 'start',
        endCursor: 'end',
      },
      totalCount: threads.length,
    },
  },
});

const buildStore = () => {
  const store = createStore();

  store.set(currentUserWorkspaceState.atom, {
    permissionFlags: [PermissionFlagType.AI],
  } as never);

  return store;
};

const getWrapper = (store: ReturnType<typeof createStore>) =>
  function Wrapper({ children }: { children: ReactNode }) {
    return <JotaiProvider store={store}>{children}</JotaiProvider>;
  };

const renderRefresh = (store: ReturnType<typeof createStore>) =>
  renderHook(
    () => ({
      ...useLoadInboxThreadList(),
      ...useLoadAiChatThread(),
    }),
    { wrapper: getWrapper(store) },
  ).result;

describe('useLoadInboxThreadList', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    refreshAiChatThreadPermissions.mockResolvedValue(undefined);
  });

  it('loads the most recently active chats and the member read state', async () => {
    const store = buildStore();
    const thread = buildThread('thread-1', 'Loaded thread');
    queryMock.mockResolvedValue(buildPage([thread]));
    const result = renderRefresh(store);

    await act(async () => {
      await result.current.loadInboxThreadList();
    });

    expect(queryMock).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: expect.objectContaining({
          orderBy: [{ lastActivityAt: 'DescNullsLast' }],
          lastCursor: null,
        }),
        fetchPolicy: 'network-only',
      }),
    );
    expect(store.get(inboxRecentThreadsSelector.atom)).toMatchObject([
      { id: 'thread-1', title: 'Loaded thread' },
    ]);
  });

  it("keeps the member's own inbox state from the page, and newer streamed rows", async () => {
    const store = buildStore();
    store.set(currentWorkspaceMemberState.atom, {
      id: 'member-id',
    } as never);
    const buildParticipant = (
      threadId: string,
      workspaceMemberId: string,
      updatedAt: string,
    ) => ({
      __typename: 'InboxThreadParticipant',
      id: `${threadId}-${workspaceMemberId}`,
      threadId,
      workspaceMemberId,
      lastReadAt: '2026-10-01T10:00:00.000Z',
      archivedAt: null,
      snoozedUntil: null,
      isSubscribed: true,
      lastMentionedAt: null,
      mentionsResolvedAt: null,
      updatedAt,
    });
    const streamedParticipant = {
      __typename: 'AgentChatThreadParticipant' as const,
      id: 'thread-2-member-id',
      threadId: 'thread-2',
      lastReadAt: null,
      archivedAt: null,
      snoozedUntil: null,
      isSubscribed: true,
      lastMentionedAt: null,
      mentionsResolvedAt: null,
      updatedAt: '2026-10-01T10:05:00.000Z',
    };
    store.set(aiChatThreadParticipantsState.atom, {
      isLoaded: false,
      rowsByThreadId: { 'thread-2': streamedParticipant },
    });
    queryMock.mockResolvedValue(
      buildPage([
        {
          ...buildThread('thread-1', 'First'),
          participants: {
            edges: [
              {
                node: buildParticipant(
                  'thread-1',
                  'member-id',
                  '2026-10-01T10:00:00.000Z',
                ),
              },
              {
                node: buildParticipant(
                  'thread-1',
                  'other-member-id',
                  '2026-10-01T10:00:00.000Z',
                ),
              },
            ],
          },
        } as AiChatThreadRecord,
        {
          ...buildThread('thread-2', 'Second'),
          participants: {
            edges: [
              {
                node: buildParticipant(
                  'thread-2',
                  'member-id',
                  '2026-10-01T10:00:00.000Z',
                ),
              },
            ],
          },
        } as AiChatThreadRecord,
      ]),
    );
    const result = renderRefresh(store);

    await act(async () => {
      await result.current.loadInboxThreadList();
    });

    expect(
      store.get(aiChatThreadParticipantsState.atom).rowsByThreadId,
    ).toEqual({
      'thread-1': {
        __typename: 'AgentChatThreadParticipant' as const,
        id: 'thread-1-member-id',
        threadId: 'thread-1',
        lastReadAt: '2026-10-01T10:00:00.000Z',
        archivedAt: null,
        snoozedUntil: null,
        isSubscribed: true,
        lastMentionedAt: null,
        mentionsResolvedAt: null,
        updatedAt: '2026-10-01T10:00:00.000Z',
      },
      'thread-2': streamedParticipant,
    });
    expect(store.get(inboxRecentThreadsSelector.atom)[0]).not.toHaveProperty(
      'participants',
    );
  });

  it('ignores a stale response when a newer refresh has started', async () => {
    const store = buildStore();
    queryMock
      .mockResolvedValueOnce(buildPage([buildThread('old', 'Old chat')]))
      .mockResolvedValueOnce(buildPage([buildThread('new', 'New chat')]));
    const result = renderRefresh(store);

    await act(async () => {
      const firstRefresh = result.current.loadInboxThreadList();
      const secondRefresh = result.current.loadInboxThreadList();

      await Promise.all([firstRefresh, secondRefresh]);
    });

    expect(store.get(inboxRecentThreadIdsState.atom)).toEqual(['new']);
    expect(
      store.get(aiChatThreadRecordFamilySelector.selectorFamily('old')),
    ).toBeNull();
  });

  it('drops chats the server no longer lists', async () => {
    const store = buildStore();
    store.set(inboxRecentThreadIdsState.atom, ['thread-1', 'thread-2']);
    queryMock.mockResolvedValue(
      buildPage([buildThread('thread-1', 'Refreshed title')]),
    );
    const result = renderRefresh(store);

    await act(async () => {
      await result.current.loadInboxThreadList();
    });

    expect(store.get(inboxRecentThreadIdsState.atom)).toEqual(['thread-1']);
  });

  it('leaves the list unloaded so initialization can retry a failed request', async () => {
    const store = buildStore();
    queryMock.mockRejectedValue(new Error('Network error'));
    const result = renderRefresh(store);

    await act(async () => {
      await result.current.loadInboxThreadList();
    });

    expect(store.get(inboxRecentThreadIdsState.atom)).toBeNull();
  });

  it('stores a chat opened past the loaded pages, and tells a missing chat from a failed lookup', async () => {
    const store = buildStore();
    store.set(inboxRecentThreadIdsState.atom, ['thread-1']);
    const result = renderRefresh(store);

    queryMock.mockResolvedValueOnce(
      buildPage([buildThread('old-thread', 'Old chat')]),
    );
    await act(async () => {
      expect(await result.current.loadAiChatThread('old-thread')).toMatchObject(
        { id: 'old-thread' },
      );
    });
    expect(queryMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        variables: expect.objectContaining({
          filter: expect.objectContaining({
            and: expect.arrayContaining([{ id: { eq: 'old-thread' } }]),
          }),
        }),
      }),
    );
    expect(
      store.get(aiChatThreadRecordFamilySelector.selectorFamily('old-thread')),
    ).toMatchObject({ id: 'old-thread', title: 'Old chat' });

    queryMock.mockResolvedValueOnce(buildPage([]));
    await act(async () => {
      expect(await result.current.loadAiChatThread('gone')).toBeNull();
    });

    queryMock.mockRejectedValueOnce(new Error('Network error'));
    await act(async () => {
      expect(await result.current.loadAiChatThread('unknown')).toBeUndefined();
    });
  });
});
