import { describe, expect, it } from 'vitest';

import { extractConferenceLinkUrlFromText } from 'src/logic-functions/domain/extract-conference-link-url-from-text.util';
import { isSupportedMeetingPlatformUrl } from 'src/logic-functions/domain/is-supported-meeting-platform-url.util';
import { normalizeConferenceLinkUrl } from 'src/logic-functions/domain/normalize-conference-link-url.util';

describe('Webex meeting platform', () => {
  it('accepts a Webex link as joinable', () => {
    expect(
      isSupportedMeetingPlatformUrl(
        'https://company.webex.com/company/j.php?MTID=m1234abcd',
      ),
    ).toBe(true);
  });

  it('extracts a Webex link from text', () => {
    expect(
      extractConferenceLinkUrlFromText(
        'Join at https://company.webex.com/company/j.php?MTID=m1234abcd',
      ),
    ).toBe('https://company.webex.com/company/j.php?MTID=m1234abcd');
  });

  it('keeps the meeting tracking id of a join page', () => {
    expect(
      normalizeConferenceLinkUrl({
        conferenceLinkUrl:
          'https://acme.webex.com/acme/j.php?MTID=m0a1b2c3d&sid=123',
      }),
    ).toBe('acme.webex.com/acme/j.php?mtid=m0a1b2c3d');
  });

  it('tells apart two meetings on the same site', () => {
    expect(
      normalizeConferenceLinkUrl({
        conferenceLinkUrl: 'https://acme.webex.com/acme/j.php?MTID=m0a1b2c3d',
      }),
    ).not.toBe(
      normalizeConferenceLinkUrl({
        conferenceLinkUrl: 'https://acme.webex.com/acme/j.php?MTID=m9f8e7d6c',
      }),
    );
  });

  it('keeps the whole query of a join page without a meeting tracking id', () => {
    expect(
      normalizeConferenceLinkUrl({
        conferenceLinkUrl: 'https://acme.webex.com/acme/j.php?ED=42',
      }),
    ).toBe('acme.webex.com/acme/j.php?ed=42');
  });

  it('drops the query of a personal room link', () => {
    expect(
      normalizeConferenceLinkUrl({
        conferenceLinkUrl: 'https://acme.webex.com/meet/ada?launchApp=true',
      }),
    ).toBe('acme.webex.com/meet/ada');
  });
});
