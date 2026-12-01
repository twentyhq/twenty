import { describe, expect, it, vi } from 'vitest';

import { fetchCurrentWorkspaceMemberId } from '../fetchCurrentWorkspaceMemberId';

const api = vi.hoisted(() => ({ requestGraphql: vi.fn() }));

vi.mock('../../requestGraphql', () => ({
  requestGraphql: api.requestGraphql,
}));
vi.mock('../../requireFreshSession', () => ({
  requireFreshSession: vi.fn().mockResolvedValue({}),
}));

describe('fetchCurrentWorkspaceMemberId', () => {
  it('returns the signed-in member', async () => {
    api.requestGraphql.mockResolvedValue({
      currentUser: { workspaceMember: { id: 'member-1' } },
    });

    await expect(fetchCurrentWorkspaceMemberId()).resolves.toBe('member-1');
  });

  it('fails without a member profile', async () => {
    api.requestGraphql.mockResolvedValue({
      currentUser: { workspaceMember: null },
    });

    await expect(fetchCurrentWorkspaceMemberId()).rejects.toThrow(
      'Your Twenty member profile could not be loaded.',
    );
  });
});
