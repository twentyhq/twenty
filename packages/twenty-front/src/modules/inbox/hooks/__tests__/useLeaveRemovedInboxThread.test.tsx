import { act, renderHook } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';

import { AppNavigatorContext } from '@/app/contexts/AppNavigatorContext';
import { useLeaveRemovedInboxThread } from '@/inbox/hooks/useLeaveRemovedInboxThread';
import { aiChatThreadParticipantsState } from '@/ai-chat/threads/states/aiChatThreadParticipantsState';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { setInboxThreadList } from '@/inbox/testing/setInboxThreadList';
import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';

const appNavigator = { push: jest.fn(), replace: jest.fn() };
const loadAiChatThread = jest.fn();

jest.mock('@/ai-chat/threads/hooks/useLoadAiChatThread', () => ({
  useLoadAiChatThread: () => ({ loadAiChatThread }),
}));

const REMOVED_CHAT_ID = '20202020-0000-4000-8000-0000000000aa';
const OLDER_CHAT_ID = '20202020-0000-4000-8000-0000000000bb';
const RECENT_CHAT_ID = '20202020-0000-4000-8000-0000000000cc';
const NEW_CHAT_ID = '20202020-0000-4000-8000-0000000000dd';

const buildChat = (id: string, updatedAt: string): AiChatThreadRecord => ({
  __typename: 'InboxThread',
  id,
  title: id,
  updatedAt,
  createdAt: updatedAt,
  deletedAt: null,
});

const buildFollowedParticipant = (threadId: string) => ({
  __typename: 'AgentChatThreadParticipant' as const,
  id: `participant-${threadId}`,
  threadId,
  lastReadAt: null,
  archivedAt: null,
  snoozedUntil: null,
  isSubscribed: true,
  lastMentionedAt: null,
  mentionsResolvedAt: null,
  updatedAt: '2026-09-20T00:00:00.000Z',
});

const Wrapper = ({ children }: { children: ReactNode }) => (
  <AppNavigatorContext.Provider value={appNavigator}>
    <JotaiProvider store={jotaiStore}>{children}</JotaiProvider>
  </AppNavigatorContext.Provider>
);

const leave = async () => {
  const { result } = renderHook(() => useLeaveRemovedInboxThread(), {
    wrapper: Wrapper,
  });

  await act(() => result.current.leaveRemovedInboxThread());
};

describe('useLeaveRemovedInboxThread', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetJotaiStore();
    loadAiChatThread.mockResolvedValue(null);
    jotaiStore.set(newAiChatThreadIdState.atom, NEW_CHAT_ID);
    window.history.pushState(
      null,
      '',
      `/object/inboxThread/${REMOVED_CHAT_ID}`,
    );
  });

  afterEach(() => {
    expect(appNavigator.push).not.toHaveBeenCalled();
  });

  it('moves to the most recent chat when the current one is gone', async () => {
    setInboxThreadList({
      store: jotaiStore,
      threads: [
        buildChat(OLDER_CHAT_ID, '2026-09-01T00:00:00.000Z'),
        buildChat(RECENT_CHAT_ID, '2026-09-20T00:00:00.000Z'),
      ],
    });
    jotaiStore.set(aiChatThreadParticipantsState.atom, {
      isLoaded: true,
      rowsByThreadId: Object.fromEntries(
        [OLDER_CHAT_ID, RECENT_CHAT_ID].map((threadId) => [
          threadId,
          buildFollowedParticipant(threadId),
        ]),
      ),
    });

    await leave();

    expect(appNavigator.replace).toHaveBeenCalledWith(
      `/object/inboxThread/${RECENT_CHAT_ID}`,
      null,
      { replace: true, state: null },
    );
  });

  it('opens a new chat when no chat is left', async () => {
    setInboxThreadList({ store: jotaiStore, threads: [] });

    await leave();

    expect(appNavigator.replace).toHaveBeenCalledWith('/inbox/new', null, {
      replace: true,
      state: null,
    });
  });

  it('leaves a split record view in place when a thread disappears', async () => {
    window.history.pushState(
      null,
      '',
      `/objects/inboxThreads/split/object/inboxThread/${REMOVED_CHAT_ID}`,
    );
    setInboxThreadList({ store: jotaiStore, threads: [] });

    await leave();

    expect(appNavigator.replace).not.toHaveBeenCalled();
  });

  it('stays on the new chat, which has no thread until its first message', async () => {
    setInboxThreadList({ store: jotaiStore, threads: [] });
    window.history.pushState(null, '', '/inbox/new');

    await leave();

    expect(loadAiChatThread).not.toHaveBeenCalled();
    expect(appNavigator.replace).not.toHaveBeenCalled();
  });

  it('stays on a chat that is still listed', async () => {
    setInboxThreadList({
      store: jotaiStore,
      threads: [buildChat(REMOVED_CHAT_ID, '2026-09-01T00:00:00.000Z')],
    });

    await leave();

    expect(loadAiChatThread).not.toHaveBeenCalled();
    expect(appNavigator.replace).not.toHaveBeenCalled();
  });

  it('stays on an older chat that exists past the loaded pages', async () => {
    setInboxThreadList({
      store: jotaiStore,
      threads: [buildChat(RECENT_CHAT_ID, '2026-09-20T00:00:00.000Z')],
    });
    loadAiChatThread.mockResolvedValue(
      buildChat(REMOVED_CHAT_ID, '2025-01-01T00:00:00.000Z'),
    );

    await leave();

    expect(loadAiChatThread).toHaveBeenCalledWith(REMOVED_CHAT_ID);
    expect(appNavigator.replace).not.toHaveBeenCalled();
  });
});
