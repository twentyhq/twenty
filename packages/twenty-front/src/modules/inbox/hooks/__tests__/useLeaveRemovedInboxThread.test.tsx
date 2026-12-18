import { act, renderHook } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';

import { useLeaveRemovedInboxThread } from '@/inbox/hooks/useLeaveRemovedInboxThread';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { setInboxThreadList } from '@/inbox/testing/setInboxThreadList';
import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';

const projectAiChatThreadToUrl = jest.fn();
const loadAiChatThread = jest.fn();

jest.mock('@/ai-chat/hooks/useProjectAiChatThreadToUrl', () => ({
  useProjectAiChatThreadToUrl: () => ({ projectAiChatThreadToUrl }),
}));

jest.mock('@/ai-chat/threads/hooks/useLoadAiChatThread', () => ({
  useLoadAiChatThread: () => ({ loadAiChatThread }),
}));

const REMOVED_CHAT_ID = '20202020-0000-4000-8000-0000000000aa';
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
      `/objects/inboxThreads/split/object/inboxThread/${REMOVED_CHAT_ID}`,
    );
  });

  it('opens a new chat when the current chat was removed', async () => {
    setInboxThreadList({
      store: jotaiStore,
      threads: [buildChat(RECENT_CHAT_ID, '2026-09-20T00:00:00.000Z')],
    });

    await leave();

    expect(projectAiChatThreadToUrl).toHaveBeenCalledWith(NEW_CHAT_ID);
  });

  it('stays on the new chat, which has no thread until its first message', async () => {
    setInboxThreadList({ store: jotaiStore, threads: [] });
    window.history.pushState(null, '', '/inbox/new');

    await leave();

    expect(loadAiChatThread).not.toHaveBeenCalled();
    expect(projectAiChatThreadToUrl).not.toHaveBeenCalled();
  });

  it('stays on a chat that is still listed', async () => {
    setInboxThreadList({
      store: jotaiStore,
      threads: [buildChat(REMOVED_CHAT_ID, '2026-09-01T00:00:00.000Z')],
    });

    await leave();

    expect(loadAiChatThread).not.toHaveBeenCalled();
    expect(projectAiChatThreadToUrl).not.toHaveBeenCalled();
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
    expect(projectAiChatThreadToUrl).not.toHaveBeenCalled();
  });
});
