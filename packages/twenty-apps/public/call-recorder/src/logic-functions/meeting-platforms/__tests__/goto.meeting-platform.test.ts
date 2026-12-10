import { describe, expect, it } from 'vitest';

import { extractConferenceLinkUrlFromText } from 'src/logic-functions/domain/extract-conference-link-url-from-text.util';
import { isSupportedMeetingPlatformUrl } from 'src/logic-functions/domain/is-supported-meeting-platform-url.util';

describe('GoTo meeting platform', () => {
  it('accepts a GoTo Meeting link as joinable', () => {
    expect(
      isSupportedMeetingPlatformUrl(
        'https://global.gotomeeting.com/join/123456789',
      ),
    ).toBe(true);
  });

  it('extracts a GoTo Meeting link from text', () => {
    expect(
      extractConferenceLinkUrlFromText(
        'https://global.gotomeeting.com/join/123456789',
      ),
    ).toBe('https://global.gotomeeting.com/join/123456789');
  });
});
