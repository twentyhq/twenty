import { describe, expect, it } from 'vitest';

import { formatAddedDate } from '../formatAddedDate';

describe('formatAddedDate', () => {
  it('reads like Twenty identifier bar', () => {
    expect(
      formatAddedDate({
        createdAt: '2026-11-27T10:00:00.000Z',
        now: new Date('2026-11-29T12:00:00.000Z').getTime(),
      }),
    ).toBe('Added 2 days ago');
  });
});
