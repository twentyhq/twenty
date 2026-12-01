import { describe, expect, it, vi } from 'vitest';

import { fetchRecentChats } from '../fetchRecentChats';

const api = vi.hoisted(() => ({ queryChatThreads: vi.fn() }));

vi.mock('../queryChatThreads', () => ({
  queryChatThreads: api.queryChatThreads,
}));

describe('fetchRecentChats', () => {
  it("reads the person's own assistant chats", async () => {
    api.queryChatThreads.mockResolvedValue({
      threads: [],
      endCursor: null,
      hasNextPage: false,
    });

    await fetchRecentChats({ after: 'cursor-1' });

    const [{ getFilter, after }] = api.queryChatThreads.mock.calls[0];

    expect(after).toBe('cursor-1');
    expect(getFilter('member-1')).toEqual({
      workspaceMemberId: { eq: 'member-1' },
      conversationType: { eq: 'STANDARD' },
    });
  });
});
