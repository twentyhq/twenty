import { describe, expect, it } from 'vitest';

import { formatAddedDate } from '../formatAddedDate';

describe('formatAddedDate', () => {
  it('counts whole days for an older record', () => {
    expect(
      formatAddedDate({
        createdAt: '2026-11-27T10:00:00.000Z',
        now: new Date('2026-11-29T12:00:00.000Z').getTime(),
      }),
    ).toBe('Added 2 days ago');
  });

  it('says yesterday for a one-day gap', () => {
    expect(
      formatAddedDate({
        createdAt: '2026-11-28T12:00:00.000Z',
        now: new Date('2026-11-29T12:00:00.000Z').getTime(),
      }),
    ).toBe('Added yesterday');
  });

  it('rounds a record under a minute old up to one minute', () => {
    expect(
      formatAddedDate({
        createdAt: '2026-11-29T11:59:30.000Z',
        now: new Date('2026-11-29T12:00:00.000Z').getTime(),
      }),
    ).toBe('Added 1 minute ago');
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
