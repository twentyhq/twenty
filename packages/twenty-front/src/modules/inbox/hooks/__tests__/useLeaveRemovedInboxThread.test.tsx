import { act, renderHook } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';

import { AppNavigatorContext } from '@/app/contexts/AppNavigatorContext';
import { useLeaveRemovedInboxThread } from '@/inbox/hooks/useLeaveRemovedInboxThread';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { type InboxThreadListItemData } from '@/inbox/types/InboxThreadListItemData';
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

const buildChat = (id: string): InboxThreadListItemData => ({
  id,
  title: id,
  deletedAt: null,
  isUnread: false,
});

const Wrapper = ({ children }: { children: ReactNode }) => (
  <AppNavigatorContext.Provider value={appNavigator}>
    <JotaiProvider store={jotaiStore}>{children}</JotaiProvider>
  </AppNavigatorContext.Provider>
);

const leave = async (recentThreads: InboxThreadListItemData[] = []) => {
  const { result } = renderHook(() => useLeaveRemovedInboxThread(), {
    wrapper: Wrapper,
  });

  await act(() => result.current.leaveRemovedInboxThread(recentThreads));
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
    loadAiChatThread.mockImplementation(async (threadId: string) =>
      threadId === REMOVED_CHAT_ID ? null : { id: threadId },
    );

    await leave([
      buildChat(REMOVED_CHAT_ID),
      buildChat(RECENT_CHAT_ID),
      buildChat(OLDER_CHAT_ID),
    ]);

    expect(appNavigator.replace).toHaveBeenCalledWith(
      `/object/inboxThread/${RECENT_CHAT_ID}`,
      null,
      { replace: true, state: null },
    );
  });

  it('skips a listed chat that was removed along with the current one', async () => {
    loadAiChatThread.mockImplementation(async (threadId: string) =>
      threadId === OLDER_CHAT_ID ? { id: OLDER_CHAT_ID } : null,
    );

    await leave([
      buildChat(REMOVED_CHAT_ID),
      buildChat(RECENT_CHAT_ID),
      buildChat(OLDER_CHAT_ID),
    ]);

    expect(appNavigator.replace).toHaveBeenCalledWith(
      `/object/inboxThread/${OLDER_CHAT_ID}`,
      null,
      { replace: true, state: null },
    );
  });

  it('opens a new chat when no chat is left', async () => {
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

    await leave();

    expect(appNavigator.replace).not.toHaveBeenCalled();
  });

  it('stays on the new chat, which has no thread until its first message', async () => {
    window.history.pushState(null, '', '/inbox/new');

    await leave();

    expect(loadAiChatThread).not.toHaveBeenCalled();
    expect(appNavigator.replace).not.toHaveBeenCalled();
  });

  it('stays on a chat that still exists, listed or not', async () => {
    loadAiChatThread.mockResolvedValue({ id: REMOVED_CHAT_ID });

    await leave([buildChat(RECENT_CHAT_ID)]);

    expect(loadAiChatThread).toHaveBeenCalledWith(REMOVED_CHAT_ID);
    expect(appNavigator.replace).not.toHaveBeenCalled();
  });

  it('stays put when the chat could not be checked', async () => {
    loadAiChatThread.mockResolvedValue(undefined);

    await leave([buildChat(RECENT_CHAT_ID)]);

    expect(appNavigator.replace).not.toHaveBeenCalled();
  });
});
