import { describe, expect, it } from 'vitest';

import { isSupportedMeetingPlatformUrl } from 'src/logic-functions/domain/is-supported-meeting-platform-url.util';

describe('isSupportedMeetingPlatformUrl', () => {
  it.each([
    ['a ro.am link', 'https://ro.am/r/#/d/123'],
    ['a Daily link', 'https://example.daily.co/room'],
    ['a Whereby link', 'https://whereby.com/team-room'],
    ['a non-conferencing URL', 'https://docs.google.com/document/d/abc'],
    ['an empty string', ''],
    ['a blank string', '   '],
  ])('returns false for %s', (_label, url) => {
    expect(isSupportedMeetingPlatformUrl(url)).toBe(false);
  });

  it('returns false for null and undefined', () => {
    expect(isSupportedMeetingPlatformUrl(null)).toBe(false);
    expect(isSupportedMeetingPlatformUrl(undefined)).toBe(false);
  });
});
