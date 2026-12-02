import { describe, expect, it, vi } from 'vitest';

import { fetchInboxUnreadCount } from '../fetchInboxUnreadCount';

const api = vi.hoisted(() => ({ requestGraphql: vi.fn() }));

vi.mock('../../requestGraphql', () => ({
  requestGraphql: api.requestGraphql,
}));
vi.mock('../../requireFreshSession', () => ({
  requireFreshSession: vi.fn().mockResolvedValue({}),
}));

describe('fetchInboxUnreadCount', () => {
  it('reads the unread open thread count from the metadata endpoint', async () => {
    api.requestGraphql.mockResolvedValue({
      agentChatOpenThreadsSummary: { unreadOpenThreadCount: 4 },
    });

    await expect(fetchInboxUnreadCount()).resolves.toBe(4);
    expect(api.requestGraphql).toHaveBeenCalledWith(
      expect.objectContaining({ endpoint: 'metadata' }),
    );
  });

  it('counts nothing when the summary is missing', async () => {
    api.requestGraphql.mockResolvedValue({});

    await expect(fetchInboxUnreadCount()).resolves.toBe(0);
  });
});
