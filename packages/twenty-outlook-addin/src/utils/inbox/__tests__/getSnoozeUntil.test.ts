import { describe, expect, it } from 'vitest';

import { getSnoozeUntil } from '../getSnoozeUntil';

describe('getSnoozeUntil', () => {
  it.each([
    [new Date(2026, 11, 1, 18, 30), new Date(2026, 11, 2, 9, 0)],
    [new Date(2026, 10, 30, 8, 0), new Date(2026, 11, 1, 9, 0)],
    [new Date(2026, 11, 31, 23, 59), new Date(2027, 0, 1, 9, 0)],
  ])('snoozes %s until the next morning at 9:00', (now, expected) => {
    expect(getSnoozeUntil(now)).toEqual(expected);
  });
});
