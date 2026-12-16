import { describe, expect, it } from 'vitest';

import { parseUnipileTimestamp } from 'src/unipile/utils/parse-unipile-timestamp.util';

const ISO_DATE = '2026-12-15T19:47:27.000Z';
const TIMESTAMP_MS = Date.parse(ISO_DATE);

describe('parseUnipileTimestamp', () => {
  it.each([
    ['an ISO date', ISO_DATE],
    ['epoch seconds', TIMESTAMP_MS / 1000],
    ['epoch seconds as text', `${TIMESTAMP_MS / 1000}`],
    ['epoch milliseconds', TIMESTAMP_MS],
  ])('reads %s', (_, value) => {
    expect(parseUnipileTimestamp(value)).toBe(TIMESTAMP_MS);
  });

  it.each([
    ['', ''],
    ['text', 'yesterday'],
    ['nothing', undefined],
    ['zero', 0],
  ])('returns nothing for %s', (_, value) => {
    expect(parseUnipileTimestamp(value)).toBeUndefined();
  });
});
