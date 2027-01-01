import { describe, expect, it } from 'vitest';

import { formatFreeCallRecordingMinutes } from 'src/front-components/utils/format-free-call-recording-minutes.util';

describe('formatFreeCallRecordingMinutes', () => {
  it.each([
    { minutes: 0, expected: '0m' },
    { minutes: 45, expected: '45m' },
    { minutes: 300, expected: '5h' },
    { minutes: 440, expected: '7h 20m' },
    { minutes: 2_400, expected: '40h' },
  ])('formats $minutes minutes as $expected', ({ minutes, expected }) => {
    expect(formatFreeCallRecordingMinutes(minutes)).toBe(expected);
  });
});
