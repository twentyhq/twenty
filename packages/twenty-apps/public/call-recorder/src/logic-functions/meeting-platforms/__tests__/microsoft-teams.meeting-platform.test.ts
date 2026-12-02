import { describe, expect, it } from 'vitest';

import { extractConferenceLinkUrlFromText } from 'src/logic-functions/domain/extract-conference-link-url-from-text.util';
import { isSupportedMeetingPlatformUrl } from 'src/logic-functions/domain/is-supported-meeting-platform-url.util';
import { normalizeConferenceLinkUrl } from 'src/logic-functions/domain/normalize-conference-link-url.util';

describe('Microsoft Teams meeting platform', () => {
  it('accepts a Teams link as joinable', () => {
    expect(
      isSupportedMeetingPlatformUrl(
        'https://teams.microsoft.com/l/meetup-join/19%3ameeting_ABC%40thread.v2/0',
      ),
    ).toBe(true);
  });

  it('extracts a Teams link from text', () => {
    expect(
      extractConferenceLinkUrlFromText(
        'Click here to join: https://teams.microsoft.com/l/meetup-join/19%3ameeting_ABC123%40thread.v2/0?context=%7b%22Tid%22%3a%22111%22%7d',
      ),
    ).toBe(
      'https://teams.microsoft.com/l/meetup-join/19%3ameeting_ABC123%40thread.v2/0?context=%7b%22Tid%22%3a%22111%22%7d',
    );
  });

  it('drops the context of a Teams link', () => {
    expect(
      normalizeConferenceLinkUrl(
        'https://teams.microsoft.com/l/meetup-join/19%3ameeting_abc%40thread.v2/0?context=%7b%7d',
      ),
    ).toBe('teams.microsoft.com/l/meetup-join/19%3ameeting_abc%40thread.v2/0');
  });
});
