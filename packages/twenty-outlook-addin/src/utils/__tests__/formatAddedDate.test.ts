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

  it('keeps the direction of a date in the future', () => {
    expect(
      formatAddedDate({
        createdAt: '2026-12-01T12:00:00.000Z',
        now: new Date('2026-11-29T12:00:00.000Z').getTime(),
      }),
    ).toBe('Added in 2 days');
  });

  it('returns nothing for a date it cannot read', () => {
    expect(formatAddedDate({ createdAt: 'not a date' })).toBeNull();
  });
});
