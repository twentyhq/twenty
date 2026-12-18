import { act, renderHook } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { AppPath } from 'twenty-shared/types';

import { useLeaveRemovedInboxThread } from '@/inbox/hooks/useLeaveRemovedInboxThread';
import { aiChatThreadParticipantsState } from '@/ai-chat/threads/states/aiChatThreadParticipantsState';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { setInboxThreadList } from '@/inbox/testing/setInboxThreadList';
import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';

const navigateApp = jest.fn();
const loadAiChatThread = jest.fn();

jest.mock('~/hooks/useNavigateApp', () => ({
  useNavigateApp: () => navigateApp,
}));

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
  <JotaiProvider store={jotaiStore}>{children}</JotaiProvider>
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

  it('moves to the most recent chat when the current one is gone', async () => {
    setInboxThreadList(jotaiStore, [
      buildChat(OLDER_CHAT_ID, '2026-09-01T00:00:00.000Z'),
      buildChat(RECENT_CHAT_ID, '2026-09-20T00:00:00.000Z'),
    ]);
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

    expect(navigateApp).toHaveBeenCalledWith(
      AppPath.RecordShowPage,
      { objectNameSingular: 'inboxThread', objectRecordId: RECENT_CHAT_ID },
      undefined,
      { replace: true, state: null },
    );
  });

  it('opens a new chat when no chat is left', async () => {
    setInboxThreadList(jotaiStore, []);

    await leave();

    expect(navigateApp).toHaveBeenCalledWith(
      AppPath.AiChatInbox,
      { threadId: 'new' },
      undefined,
      { replace: true, state: null },
    );
  });

  it('leaves a split record view in place when a thread disappears', async () => {
    window.history.pushState(
      null,
      '',
      `/objects/inboxThreads/split/object/inboxThread/${REMOVED_CHAT_ID}`,
    );
    setInboxThreadList(jotaiStore, []);

    await leave();

    expect(navigateApp).not.toHaveBeenCalled();
  });

  it('stays on the new chat, which has no thread until its first message', async () => {
    setInboxThreadList(jotaiStore, []);
    window.history.pushState(null, '', '/inbox/new');

    await leave();

    expect(loadAiChatThread).not.toHaveBeenCalled();
    expect(navigateApp).not.toHaveBeenCalled();
  });

  it('stays on a chat that is still listed', async () => {
    setInboxThreadList(jotaiStore, [
      buildChat(REMOVED_CHAT_ID, '2026-09-01T00:00:00.000Z'),
    ]);

    await leave();

    expect(loadAiChatThread).not.toHaveBeenCalled();
    expect(navigateApp).not.toHaveBeenCalled();
  });

  it('stays on an older chat that exists past the loaded pages', async () => {
    setInboxThreadList(jotaiStore, [
      buildChat(RECENT_CHAT_ID, '2026-09-20T00:00:00.000Z'),
    ]);
    loadAiChatThread.mockResolvedValue(
      buildChat(REMOVED_CHAT_ID, '2025-01-01T00:00:00.000Z'),
    );

    await leave();

    expect(loadAiChatThread).toHaveBeenCalledWith(REMOVED_CHAT_ID);
    expect(navigateApp).not.toHaveBeenCalled();
  });
});
