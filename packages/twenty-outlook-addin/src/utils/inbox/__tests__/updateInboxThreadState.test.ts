import { describe, expect, it, vi } from 'vitest';

import { updateInboxThreadState } from '../updateInboxThreadState';

const api = vi.hoisted(() => ({ requestGraphql: vi.fn() }));

vi.mock('../../requestGraphql', () => ({
  requestGraphql: api.requestGraphql,
}));
vi.mock('../../requireFreshSession', () => ({
  requireFreshSession: vi.fn().mockResolvedValue({}),
}));

describe('updateInboxThreadState', () => {
  it('snoozes one thread until the given time on the metadata endpoint', async () => {
    api.requestGraphql.mockResolvedValue({});

    await updateInboxThreadState({
      threadId: 'thread-1',
      action: 'SNOOZE',
      snoozedUntil: new Date('2026-12-02T08:00:00.000Z'),
    });

    expect(api.requestGraphql).toHaveBeenCalledWith(
      expect.objectContaining({
        endpoint: 'metadata',
        variables: {
          threadIds: ['thread-1'],
          action: 'SNOOZE',
          snoozedUntil: '2026-12-02T08:00:00.000Z',
        },
      }),
    );
  });
});
