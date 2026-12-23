import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { formatFreeCallRecordingResetDate } from 'src/front-components/utils/format-free-call-recording-reset-date.util';

describe('formatFreeCallRecordingResetDate', () => {
  const originalTimeZone = process.env.TZ;

  beforeEach(() => {
    process.env.TZ = 'America/Los_Angeles';
  });

  afterEach(() => {
    process.env.TZ = originalTimeZone;
  });

  it('shows the first day of the month west of UTC', () => {
    expect(
      formatFreeCallRecordingResetDate({
        resetsAt: '2027-01-01T00:00:00.000Z',
        locale: 'en-US',
      }),
    ).toBe('Jan 1');
  });
});
