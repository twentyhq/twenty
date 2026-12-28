import { act, renderHook } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';

import { aiChatThreadParticipantsState } from '@/ai-chat/threads/states/aiChatThreadParticipantsState';
import { INBOX_THREADS_LOAD_MAX_RETRY_COUNT } from '@/inbox/constants/InboxThreadsLoadMaxRetryCount';
import { useRetryFailedInboxThreadsLoad } from '@/inbox/hooks/useRetryFailedInboxThreadsLoad';

const ONE_HOUR_MS = 60 * 60 * 1000;

const renderRetry = ({ hasLoadFailed }: { hasLoadFailed: boolean }) => {
  const store = createStore();
  const refreshThreads = jest.fn();

  renderHook(
    () => useRetryFailedInboxThreadsLoad({ hasLoadFailed, refreshThreads }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <JotaiProvider store={store}>{children}</JotaiProvider>
      ),
    },
  );

  return { store, refreshThreads };
};

describe('useRetryFailedInboxThreadsLoad', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('retries a failed first load a few times, then gives up', () => {
    const { refreshThreads } = renderRetry({ hasLoadFailed: true });

    act(() => jest.advanceTimersByTime(3000));
    expect(refreshThreads).toHaveBeenCalledTimes(1);

    for (
      let attempt = 0;
      attempt <= INBOX_THREADS_LOAD_MAX_RETRY_COUNT;
      attempt++
    ) {
      act(() => jest.advanceTimersByTime(ONE_HOUR_MS));
    }

    expect(refreshThreads).toHaveBeenCalledTimes(
      INBOX_THREADS_LOAD_MAX_RETRY_COUNT,
    );
  });

  it('stops retrying once the member state is loaded', () => {
    const { store, refreshThreads } = renderRetry({ hasLoadFailed: true });

    act(() => jest.advanceTimersByTime(3000));
    act(() =>
      store.set(aiChatThreadParticipantsState.atom, {
        isLoaded: true,
        rowsByThreadId: {},
      }),
    );
    act(() => jest.advanceTimersByTime(ONE_HOUR_MS));

    expect(refreshThreads).toHaveBeenCalledTimes(1);
  });

  it('does nothing while the load has not failed', () => {
    const { refreshThreads } = renderRetry({ hasLoadFailed: false });

    act(() => jest.advanceTimersByTime(ONE_HOUR_MS));

    expect(refreshThreads).not.toHaveBeenCalled();
  });
});
