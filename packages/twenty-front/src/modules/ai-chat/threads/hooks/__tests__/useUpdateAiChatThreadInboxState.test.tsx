import { act, renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { type ReactNode } from 'react';

import { useUpdateAiChatThreadInboxState } from '@/ai-chat/threads/hooks/useUpdateAiChatThreadInboxState';
import { aiChatThreadParticipantsState } from '@/ai-chat/threads/states/aiChatThreadParticipantsState';
import { aiChatThreadViewVisitFamilyState } from '@/ai-chat/states/view/aiChatThreadViewVisitFamilyState';
import { getInboxThreadActionFromSelection } from '@/ai-chat/threads/utils/getInboxThreadActionFromSelection';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import {
  AgentChatInboxAction,
  AgentChatInboxActionTarget,
  UpdateAgentChatThreadInboxStateByFilterDocument,
} from '~/generated-metadata/graphql';

const THREAD_ID = '20202020-0000-4000-8000-0000000000aa';
const OTHER_THREAD_ID = '20202020-0000-4000-8000-0000000000bb';
const FILTER_EXCLUDING_OTHER_THREAD = {
  not: { id: { in: [OTHER_THREAD_ID] } },
};
const LAST_ACTIVITY_AT = '2026-10-01T10:00:00.000Z';
const READ_PARTICIPANT = {
  __typename: 'AgentChatThreadParticipant' as const,
  threadId: THREAD_ID,
  lastReadAt: LAST_ACTIVITY_AT,
  archivedAt: null,
  snoozedUntil: null,
  isSubscribed: true,
  lastMentionedAt: null,
  mentionsResolvedAt: null,
  id: 'participant-id',
  updatedAt: '2026-10-01T10:00:00.000Z',
};

const mutate = jest.fn();
const enqueueToast = jest.fn();

jest.mock('@apollo/client/react', () => ({
  ...jest.requireActual('@apollo/client/react'),
  useApolloClient: () => ({ mutate }),
}));

jest.mock('twenty-ui/components/feedback', () => ({
  ...jest.requireActual('twenty-ui/components/feedback'),
  useToast: () => ({ enqueueToast }),
}));

const buildAcceptedResponse = (writtenThreadIds: string[]) => ({
  data: {
    updateAgentChatThreadInboxState: writtenThreadIds.map((threadId) => ({
      threadId,
    })),
  },
});

const renderUpdateInboxState = () => {
  const store = createStore();

  store.set(recordStoreFamilyState.atomFamily(THREAD_ID), {
    __typename: 'InboxThread',
    id: THREAD_ID,
    lastActivityAt: LAST_ACTIVITY_AT,
  } as never);
  store.set(aiChatThreadParticipantsState.atom, {
    isLoaded: true,
    rowsByThreadId: {},
  });

  const { result } = renderHook(() => useUpdateAiChatThreadInboxState(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <Provider store={store}>{children}</Provider>
    ),
  });

  return { result, store };
};

describe('useUpdateAiChatThreadInboxState', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('reads a thread up to its last activity before the server answers, without following it', async () => {
    mutate.mockReturnValue(new Promise(() => undefined));
    const { result, store } = renderUpdateInboxState();

    act(() => {
      void result.current.updateAiChatThreadInboxState({
        threadIds: [THREAD_ID],
        action: AgentChatInboxAction.READ,
      });
    });

    expect(
      store.get(aiChatThreadParticipantsState.atom).rowsByThreadId[THREAD_ID],
    ).toEqual({
      threadId: THREAD_ID,
      lastReadAt: LAST_ACTIVITY_AT,
      archivedAt: null,
      snoozedUntil: null,
      isSubscribed: false,
      lastMentionedAt: null,
      mentionsResolvedAt: null,
    });
  });

  it('archives every selected thread in one request the server accepted', async () => {
    mutate.mockResolvedValue(
      buildAcceptedResponse([THREAD_ID, OTHER_THREAD_ID]),
    );
    const { result, store } = renderUpdateInboxState();

    await act(async () => {
      await result.current.updateAiChatThreadInboxState({
        threadIds: [THREAD_ID, OTHER_THREAD_ID],
        action: AgentChatInboxAction.ARCHIVE,
      });
    });

    const participants = store.get(
      aiChatThreadParticipantsState.atom,
    ).rowsByThreadId;

    expect(participants[THREAD_ID]).toMatchObject({
      archivedAt: expect.any(String),
      isSubscribed: true,
    });
    expect(participants[OTHER_THREAD_ID]?.archivedAt).toEqual(
      expect.any(String),
    );
    expect(mutate).toHaveBeenCalledTimes(1);
  });

  it('sends the filter once and updates only loaded threads optimistically', async () => {
    const { result, store } = renderUpdateInboxState();

    mutate.mockResolvedValue({ data: { skippedCount: 0 } });

    await act(async () => {
      await result.current.updateAiChatThreadInboxState({
        threadIds: [THREAD_ID],
        filter: FILTER_EXCLUDING_OTHER_THREAD,
        action: AgentChatInboxAction.ARCHIVE,
      });
    });

    expect(mutate).toHaveBeenCalledTimes(1);
    expect(mutate).toHaveBeenCalledWith({
      mutation: UpdateAgentChatThreadInboxStateByFilterDocument,
      variables: {
        filter: FILTER_EXCLUDING_OTHER_THREAD,
        action: AgentChatInboxAction.ARCHIVE,
        target: AgentChatInboxActionTarget.PERSONAL,
      },
    });
    const { rowsByThreadId } = store.get(aiChatThreadParticipantsState.atom);

    expect(rowsByThreadId[THREAD_ID]?.archivedAt).toEqual(expect.any(String));
    expect(rowsByThreadId[OTHER_THREAD_ID]).toBeUndefined();
  });

  it('updates checked subscriptions immediately and restores unconfirmed rows after a skip', async () => {
    const { result, store } = renderUpdateInboxState();
    const threadIds = [THREAD_ID, OTHER_THREAD_ID];
    const action = getInboxThreadActionFromSelection({
      selection: { threadIds },
    });

    mutate.mockResolvedValue({ data: { skippedCount: 1 } });

    await act(async () => {
      const update = result.current.updateAiChatThreadInboxState({
        ...action!.input,
        action: AgentChatInboxAction.UNSUBSCRIBE,
      });

      const { rowsByThreadId } = store.get(aiChatThreadParticipantsState.atom);

      expect(rowsByThreadId[THREAD_ID]?.isSubscribed).toBe(false);
      expect(rowsByThreadId[OTHER_THREAD_ID]?.isSubscribed).toBe(false);

      store.set(aiChatThreadParticipantsState.atom, {
        isLoaded: true,
        rowsByThreadId: {
          ...rowsByThreadId,
          [THREAD_ID]: { ...READ_PARTICIPANT, isSubscribed: false },
        },
      });

      await update;
    });

    const { rowsByThreadId } = store.get(aiChatThreadParticipantsState.atom);

    expect(rowsByThreadId[THREAD_ID]?.isSubscribed).toBe(false);
    expect(rowsByThreadId[OTHER_THREAD_ID]).toBeUndefined();
  });

  it('waits for subscription updates when Select All can include ineligible threads', async () => {
    const { result, store } = renderUpdateInboxState();
    mutate.mockResolvedValue({ data: { skippedCount: 1 } });

    await act(async () => {
      const update = result.current.updateAiChatThreadInboxState({
        threadIds: [THREAD_ID],
        filter: FILTER_EXCLUDING_OTHER_THREAD,
        isSelectAll: true,
        action: AgentChatInboxAction.SUBSCRIBE,
      });

      expect(
        store.get(aiChatThreadParticipantsState.atom).rowsByThreadId[THREAD_ID],
      ).toBeUndefined();

      await update;
    });

    expect(
      store.get(aiChatThreadParticipantsState.atom).rowsByThreadId[THREAD_ID],
    ).toBeUndefined();
  });

  it('puts back the member state of a thread the server skipped', async () => {
    mutate.mockResolvedValue(buildAcceptedResponse([OTHER_THREAD_ID]));
    const { result, store } = renderUpdateInboxState();

    store.set(aiChatThreadParticipantsState.atom, {
      isLoaded: true,
      rowsByThreadId: { [THREAD_ID]: READ_PARTICIPANT },
    });

    await act(async () => {
      await result.current.updateAiChatThreadInboxState({
        threadIds: [THREAD_ID, OTHER_THREAD_ID],
        action: AgentChatInboxAction.UNSUBSCRIBE,
      });
    });

    const participants = store.get(
      aiChatThreadParticipantsState.atom,
    ).rowsByThreadId;

    expect(participants[THREAD_ID]).toEqual(READ_PARTICIPANT);
    expect(participants[OTHER_THREAD_ID]?.isSubscribed).toBe(false);
    expect(enqueueToast).not.toHaveBeenCalled();
  });

  it.each([
    { selection: 'explicit', filter: undefined },
    { selection: 'filtered', filter: FILTER_EXCLUDING_OTHER_THREAD },
  ])(
    'reports a missing $selection mutation result and restores the optimistic participant',
    async ({ filter }) => {
      mutate.mockResolvedValue({ data: undefined });
      const { result, store } = renderUpdateInboxState();

      await act(async () => {
        await result.current.updateAiChatThreadInboxState({
          threadIds: [THREAD_ID],
          filter,
          action: AgentChatInboxAction.ARCHIVE,
        });
      });

      expect(enqueueToast).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'error' }),
      );
      expect(
        store.get(aiChatThreadParticipantsState.atom).rowsByThreadId[THREAD_ID],
      ).toBeUndefined();
    },
  );

  it('puts the member state back and reports a refused snooze', async () => {
    mutate.mockRejectedValue(new Error('Snooze time must be in the future'));
    const { result, store } = renderUpdateInboxState();

    store.set(aiChatThreadParticipantsState.atom, {
      isLoaded: true,
      rowsByThreadId: {
        [THREAD_ID]: READ_PARTICIPANT,
      },
    });

    await act(async () => {
      await result.current.updateAiChatThreadInboxState({
        threadIds: [THREAD_ID],
        action: AgentChatInboxAction.SNOOZE,
        snoozedUntil: new Date('2026-10-02T09:00:00.000Z'),
      });
    });

    expect(
      store.get(aiChatThreadParticipantsState.atom).rowsByThreadId[THREAD_ID],
    ).toEqual(READ_PARTICIPANT);
    expect(enqueueToast).toHaveBeenCalled();
  });

  it('keeps a row the server sent while a refused change was on its way', async () => {
    const { result, store } = renderUpdateInboxState();
    const archivedParticipant = {
      ...READ_PARTICIPANT,
      archivedAt: '2026-10-01T10:05:00.000Z',
      updatedAt: '2026-10-01T10:05:00.000Z',
    };

    store.set(aiChatThreadParticipantsState.atom, {
      isLoaded: true,
      rowsByThreadId: {
        [THREAD_ID]: READ_PARTICIPANT,
      },
    });
    mutate.mockImplementation(async () => {
      store.set(aiChatThreadParticipantsState.atom, {
        isLoaded: true,
        rowsByThreadId: {
          [THREAD_ID]: archivedParticipant,
        },
      });

      throw new Error('Network error');
    });

    await act(async () => {
      await result.current.updateAiChatThreadInboxState({
        threadIds: [THREAD_ID],
        action: AgentChatInboxAction.UNREAD,
      });
    });

    expect(
      store.get(aiChatThreadParticipantsState.atom).rowsByThreadId[THREAD_ID],
    ).toEqual(archivedParticipant);
  });

  it('removes the change of a refused update on a thread without a row', async () => {
    mutate.mockRejectedValue(new Error('Network error'));
    const { result, store } = renderUpdateInboxState();

    await act(async () => {
      await result.current.updateAiChatThreadInboxState({
        threadIds: [THREAD_ID],
        action: AgentChatInboxAction.ARCHIVE,
      });
    });

    expect(
      store.get(aiChatThreadParticipantsState.atom).rowsByThreadId,
    ).toEqual({});
  });

  it('keeps the thread on screen unread when the member marks it unread', async () => {
    mutate.mockReturnValue(new Promise(() => undefined));
    const { result, store } = renderUpdateInboxState();

    store.set(
      aiChatThreadViewVisitFamilyState.atomFamily({ threadId: THREAD_ID }),
      {
        threadId: THREAD_ID,
        isUnread: false,
        lastReadAt: LAST_ACTIVITY_AT,
        isKeptUnread: false,
      },
    );

    act(() => {
      void result.current.updateAiChatThreadInboxState({
        threadIds: [THREAD_ID],
        action: AgentChatInboxAction.UNREAD,
      });
    });

    expect(
      store.get(
        aiChatThreadViewVisitFamilyState.atomFamily({ threadId: THREAD_ID }),
      ),
    ).toEqual({
      threadId: THREAD_ID,
      isUnread: true,
      lastReadAt: null,
      isKeptUnread: true,
    });
  });

  it('puts the visit back when the server refuses to mark it unread', async () => {
    mutate.mockRejectedValue(new Error('Network error'));
    const { result, store } = renderUpdateInboxState();
    const visit = {
      threadId: THREAD_ID,
      isUnread: false,
      lastReadAt: LAST_ACTIVITY_AT,
      isKeptUnread: false,
    };

    store.set(
      aiChatThreadViewVisitFamilyState.atomFamily({ threadId: THREAD_ID }),
      visit,
    );

    await act(async () => {
      await result.current.updateAiChatThreadInboxState({
        threadIds: [THREAD_ID],
        action: AgentChatInboxAction.UNREAD,
      });
    });

    expect(
      store.get(
        aiChatThreadViewVisitFamilyState.atomFamily({ threadId: THREAD_ID }),
      ),
    ).toEqual(visit);
  });

  it('keeps a visit to another chat opened while the refused request was pending', async () => {
    const { result, store } = renderUpdateInboxState();
    const otherVisit = {
      threadId: OTHER_THREAD_ID,
      isUnread: true,
      lastReadAt: null,
      isKeptUnread: false,
    };

    mutate.mockImplementation(async () => {
      store.set(
        aiChatThreadViewVisitFamilyState.atomFamily({
          threadId: OTHER_THREAD_ID,
        }),
        otherVisit,
      );
      throw new Error('Network error');
    });
    store.set(
      aiChatThreadViewVisitFamilyState.atomFamily({ threadId: THREAD_ID }),
      {
        threadId: THREAD_ID,
        isUnread: false,
        lastReadAt: LAST_ACTIVITY_AT,
        isKeptUnread: false,
      },
    );

    await act(async () => {
      await result.current.updateAiChatThreadInboxState({
        threadIds: [THREAD_ID, OTHER_THREAD_ID],
        action: AgentChatInboxAction.UNREAD,
      });
    });

    expect(
      store.get(
        aiChatThreadViewVisitFamilyState.atomFamily({
          threadId: OTHER_THREAD_ID,
        }),
      ),
    ).toEqual(otherVisit);
  });
});
