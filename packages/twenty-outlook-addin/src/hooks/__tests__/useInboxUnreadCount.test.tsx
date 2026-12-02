import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { INBOX_UNREAD_COUNT_REFRESH_MS } from '../../constants/INBOX_UNREAD_COUNT_REFRESH_MS';
import { useInboxUnreadCount } from '../useInboxUnreadCount';

const api = vi.hoisted(() => ({ fetchInboxUnreadCount: vi.fn() }));

vi.mock('../../utils/inbox/fetchInboxUnreadCount', () => ({
  fetchInboxUnreadCount: api.fetchInboxUnreadCount,
}));

const flushRequests = () => act(async () => {});

describe('useInboxUnreadCount', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    api.fetchInboxUnreadCount.mockReset();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('loads the count, then refreshes it on a timer until unmounted', async () => {
    api.fetchInboxUnreadCount.mockResolvedValueOnce(2).mockResolvedValueOnce(5);

    const { result, unmount } = renderHook(() => useInboxUnreadCount());

    await flushRequests();
    expect(result.current.unreadCount).toBe(2);

    await act(async () => {
      vi.advanceTimersByTime(INBOX_UNREAD_COUNT_REFRESH_MS);
    });
    expect(result.current.unreadCount).toBe(5);

    unmount();
    vi.advanceTimersByTime(INBOX_UNREAD_COUNT_REFRESH_MS * 3);
    expect(api.fetchInboxUnreadCount).toHaveBeenCalledTimes(2);
  });

  it('keeps the last known count when a refresh fails', async () => {
    api.fetchInboxUnreadCount
      .mockResolvedValueOnce(3)
      .mockRejectedValueOnce(new Error('Network down'));

    const { result } = renderHook(() => useInboxUnreadCount());

    await flushRequests();
    await act(async () => {
      result.current.refreshUnreadCount();
    });

    expect(result.current.unreadCount).toBe(3);
    expect(console.warn).toHaveBeenCalled();
  });

  it('ignores a slower answer to an older request', async () => {
    let resolveFirst: (count: number) => void = () => {};

    api.fetchInboxUnreadCount
      .mockReturnValueOnce(
        new Promise<number>((resolve) => {
          resolveFirst = resolve;
        }),
      )
      .mockResolvedValueOnce(1);

    const { result } = renderHook(() => useInboxUnreadCount());

    await act(async () => {
      result.current.refreshUnreadCount();
    });
    await act(async () => resolveFirst(7));

    expect(result.current.unreadCount).toBe(1);
  });
});
