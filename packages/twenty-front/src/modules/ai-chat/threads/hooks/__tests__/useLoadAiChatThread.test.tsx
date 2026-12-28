import { act, renderHook } from '@testing-library/react';
import { atom, createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';

import { useLoadAiChatThread } from '@/ai-chat/threads/hooks/useLoadAiChatThread';
import { useStoreLoadedAiChatThreads } from '@/ai-chat/threads/hooks/useStoreLoadedAiChatThreads';
import { aiChatThreadParticipantsState } from '@/ai-chat/threads/states/aiChatThreadParticipantsState';
import { aiChatThreadRecordFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadRecordFamilySelector';
import { type LoadedAiChatThread } from '@/ai-chat/threads/types/LoadedAiChatThread';
import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { PermissionFlagType } from '~/generated-metadata/graphql';
import {
  mockedUserData,
  mockedWorkspaceMemberData,
} from '~/testing/mock-data/users';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const queryMock = jest.fn();
const mockApolloCoreClient = { query: queryMock };

jest.mock('@/object-metadata/hooks/useApolloCoreClient', () => ({
  useApolloCoreClient: () => mockApolloCoreClient,
}));

const chatObjectMetadataItemAtom = atom<EnrichedObjectMetadataItem>({
  ...getMockObjectMetadataItemOrThrow('person'),
  nameSingular: 'inboxThread',
  namePlural: 'inboxThreads',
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

const MEMBER_ID = mockedWorkspaceMemberData.id;
const LOADED_AT = '2026-10-01T10:00:00.000Z';

const buildParticipant = ({
  threadId,
  workspaceMemberId,
}: {
  threadId: string;
  workspaceMemberId: string;
}) => ({
  __typename: 'InboxThreadParticipant',
  id: `${threadId}-${workspaceMemberId}`,
  threadId,
  workspaceMemberId,
  lastReadAt: LOADED_AT,
  archivedAt: null,
  snoozedUntil: null,
  isSubscribed: true,
  lastMentionedAt: null,
  mentionsResolvedAt: null,
  updatedAt: LOADED_AT,
});

const buildThread = (id: string): LoadedAiChatThread => ({
  __typename: 'InboxThread',
  id,
  title: id,
  deletedAt: null,
  createdAt: LOADED_AT,
  updatedAt: LOADED_AT,
  participants: [
    buildParticipant({ threadId: id, workspaceMemberId: MEMBER_ID }),
    buildParticipant({ threadId: id, workspaceMemberId: 'other-member-id' }),
  ],
});

const buildPage = (threads: LoadedAiChatThread[]) => ({
  data: {
    inboxThreads: {
      edges: threads.map((thread) => ({ node: thread, cursor: thread.id })),
      pageInfo: {
        hasNextPage: false,
        hasPreviousPage: false,
        startCursor: 'start',
        endCursor: 'end',
      },
    },
  },
});

const buildStore = () => {
  const store = createStore();

  store.set(currentUserWorkspaceState.atom, {
    ...mockedUserData.currentUserWorkspace,
    permissionFlags: [PermissionFlagType.AI],
  });
  store.set(currentWorkspaceMemberState.atom, mockedWorkspaceMemberData);

  return store;
};

const renderLoaders = (store: ReturnType<typeof createStore>) =>
  renderHook(
    () => ({ ...useLoadAiChatThread(), ...useStoreLoadedAiChatThreads() }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <JotaiProvider store={store}>{children}</JotaiProvider>
      ),
    },
  ).result;

const getParticipantRows = (store: ReturnType<typeof createStore>) =>
  store.get(aiChatThreadParticipantsState.atom).rowsByThreadId;

describe('useLoadAiChatThread', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    refreshAiChatThreadPermissions.mockResolvedValue(undefined);
  });

  it('stores the thread with the member’s own inbox state, and tells a missing chat from a failed lookup', async () => {
    const store = buildStore();
    const result = renderLoaders(store);

    queryMock.mockResolvedValueOnce(buildPage([buildThread('thread')]));
    await act(async () => {
      expect(await result.current.loadAiChatThread('thread')).toMatchObject({
        id: 'thread',
      });
    });

    expect(queryMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        variables: expect.objectContaining({
          filter: expect.objectContaining({
            and: expect.arrayContaining([{ id: { eq: 'thread' } }]),
          }),
        }),
        fetchPolicy: 'network-only',
      }),
    );
    expect(
      store.get(aiChatThreadRecordFamilySelector.selectorFamily('thread')),
    ).not.toHaveProperty('participants');
    expect(getParticipantRows(store)).toMatchObject({
      thread: { id: `thread-${MEMBER_ID}` },
    });

    queryMock.mockResolvedValueOnce(buildPage([]));
    await act(async () => {
      expect(await result.current.loadAiChatThread('gone')).toBeNull();
    });

    queryMock.mockRejectedValueOnce(new Error('Network error'));
    await act(async () => {
      expect(await result.current.loadAiChatThread('unknown')).toBeUndefined();
    });
  });

  it('marks the member state loaded even when no thread was loaded', () => {
    const store = buildStore();
    const result = renderLoaders(store);

    act(() => {
      result.current.storeLoadedAiChatThreads([]);
    });

    expect(store.get(aiChatThreadParticipantsState.atom).isLoaded).toBe(true);
  });

  it('keeps a row the member changed over the copy a load replays', () => {
    const store = buildStore();
    const result = renderLoaders(store);

    act(() => {
      result.current.storeLoadedAiChatThreads([buildThread('thread')]);
    });

    const loadedParticipants = store.get(aiChatThreadParticipantsState.atom);
    const markedUnread = { ...loadedParticipants.rowsByThreadId.thread };

    markedUnread.lastReadAt = null;
    store.set(aiChatThreadParticipantsState.atom, {
      isLoaded: true,
      rowsByThreadId: { thread: markedUnread },
    });

    act(() => {
      result.current.storeLoadedAiChatThreads([buildThread('thread')]);
    });

    expect(getParticipantRows(store).thread).toBe(markedUnread);
  });
});
