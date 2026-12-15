import { describe, expect, it } from 'vitest';

import { extractConferenceLinkUrlFromText } from 'src/logic-functions/domain/extract-conference-link-url-from-text.util';
import { isSupportedMeetingPlatformUrl } from 'src/logic-functions/domain/is-supported-meeting-platform-url.util';

describe('Google Meet meeting platform', () => {
  it('accepts a Meet link as joinable', () => {
    expect(
      isSupportedMeetingPlatformUrl('https://meet.google.com/abc-defg-hij'),
    ).toBe(true);
  });

  it('extracts a Meet link from text', () => {
    expect(
      extractConferenceLinkUrlFromText(
        'Join the call on https://meet.google.com/abc-defg-hij',
      ),
    ).toBe('https://meet.google.com/abc-defg-hij');
  });
});
