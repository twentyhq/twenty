import { createStore } from 'jotai';

import { aiChatThreadParticipantsState } from '@/ai-chat/threads/states/aiChatThreadParticipantsState';
import { aiChatThreadViewVisitFamilyState } from '@/ai-chat/states/view/aiChatThreadViewVisitFamilyState';
import { aiChatThreadInboxStatusFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadInboxStatusFamilySelector';
import { setInboxThreadRecords } from '@/inbox/testing/setInboxThreadRecords';

const THREAD_ID = 'unread';
const LAST_ACTIVITY_AT = '2026-10-01T10:00:00.000Z';

const buildStore = () => {
  const store = createStore();

  setInboxThreadRecords({
    store,
    threads: [
      {
        __typename: 'InboxThread',
        id: THREAD_ID,
        title: 'Unread',
        deletedAt: null,
        createdAt: LAST_ACTIVITY_AT,
        updatedAt: LAST_ACTIVITY_AT,
        lastActivityAt: LAST_ACTIVITY_AT,
      },
    ],
  });

  return store;
};

const UNREAD_PARTICIPANT = {
  [THREAD_ID]: {
    __typename: 'AgentChatThreadParticipant' as const,
    id: 'participant',
    threadId: THREAD_ID,
    lastReadAt: null,
    archivedAt: null,
    snoozedUntil: null,
    isSubscribed: true,
    lastMentionedAt: null,
    mentionsResolvedAt: null,
    updatedAt: LAST_ACTIVITY_AT,
  },
};

const isUnread = (store: ReturnType<typeof createStore>) =>
  store.get(aiChatThreadInboxStatusFamilySelector.selectorFamily(THREAD_ID))
    .isUnread;

describe('aiChatThreadInboxStatusFamilySelector', () => {
  it('reads a stored thread against the member state', () => {
    const store = buildStore();

    store.set(aiChatThreadParticipantsState.atom, {
      isLoaded: true,
      rowsByThreadId: UNREAD_PARTICIPANT,
    });

    expect(isUnread(store)).toBe(true);
  });

  it('never reads as unread for a member who does not participate', () => {
    const store = buildStore();

    store.set(aiChatThreadParticipantsState.atom, {
      isLoaded: true,
      rowsByThreadId: {},
    });

    expect(isUnread(store)).toBe(false);
  });

  it('never reads as unread before the member state loads', () => {
    expect(isUnread(buildStore())).toBe(false);
  });

  it('never reads the thread on screen as unread, unless the member kept it unread', () => {
    const store = buildStore();

    store.set(aiChatThreadParticipantsState.atom, {
      isLoaded: true,
      rowsByThreadId: UNREAD_PARTICIPANT,
    });
    store.set(
      aiChatThreadViewVisitFamilyState.atomFamily({ threadId: THREAD_ID }),
      {
        threadId: THREAD_ID,
        isUnread: true,
        lastReadAt: null,
        isKeptUnread: false,
      },
    );

    expect(isUnread(store)).toBe(false);

    store.set(
      aiChatThreadViewVisitFamilyState.atomFamily({ threadId: THREAD_ID }),
      {
        threadId: THREAD_ID,
        isUnread: true,
        lastReadAt: null,
        isKeptUnread: true,
      },
    );

    expect(isUnread(store)).toBe(true);
  });
});
