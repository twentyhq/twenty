import { describe, expect, it } from 'vitest';

import { extractConferenceLinkUrlFromText } from 'src/logic-functions/domain/extract-conference-link-url-from-text.util';
import { isSupportedMeetingPlatformUrl } from 'src/logic-functions/domain/is-supported-meeting-platform-url.util';
import { normalizeConferenceLinkUrl } from 'src/logic-functions/domain/normalize-conference-link-url.util';

describe('Zoom meeting platform', () => {
  it.each([
    'https://zoom.us/j/81234567890',
    'https://us02web.zoom.us/j/81234567890?pwd=aBc',
  ])('accepts %s as joinable', (url) => {
    expect(isSupportedMeetingPlatformUrl(url)).toBe(true);
  });

  it('rejects a Zoom marketing page', () => {
    expect(isSupportedMeetingPlatformUrl('https://zoom.us/pricing')).toBe(
      false,
    );
  });

  it.each([
    [
      'a plain text invitation',
      'Felix is inviting you to a scheduled Zoom meeting.\n\nJoin Zoom Meeting\nhttps://us02web.zoom.us/j/81234567890?pwd=aBcDeF123\n\nMeeting ID: 812 3456 7890',
      'https://us02web.zoom.us/j/81234567890?pwd=aBcDeF123',
    ],
    [
      'a bare link (location field)',
      'https://zoom.us/j/81234567890',
      'https://zoom.us/j/81234567890',
    ],
    [
      'a personal room link',
      'Join me at https://company.zoom.us/my/felix today',
      'https://company.zoom.us/my/felix',
    ],
    [
      'a Zoom Government link',
      'Join: https://example.zoomgov.com/j/1609618851',
      'https://example.zoomgov.com/j/1609618851',
    ],
  ])('extracts the link from %s', (_label, text, expectedUrl) => {
    expect(extractConferenceLinkUrlFromText(text)).toBe(expectedUrl);
  });

  it('extracts nothing from a Zoom marketing page URL', () => {
    expect(
      extractConferenceLinkUrlFromText('Learn more at https://zoom.us/pricing'),
    ).toBeUndefined();
  });

  it.each([
    ['https://zoom.us/j/123456789?pwd=abc', 'zoom.us/j/123456789'],
    ['https://us02web.zoom.us/j/123456789?pwd=abc', 'zoom.us/j/123456789'],
    ['https://acme.zoom.us/j/123456789', 'zoom.us/j/123456789'],
    ['https://us02web.zoom.us/s/123456789?zak=token', 'zoom.us/j/123456789'],
    ['https://zoom.us/wc/join/123456789', 'zoom.us/j/123456789'],
    ['https://zoom.us/wc/123456789/join', 'zoom.us/j/123456789'],
    ['https://us06web.zoom.us/w/987654321?tk=token', 'zoom.us/w/987654321'],
    ['https://agency.zoomgov.com/j/123456789', 'zoomgov.com/j/123456789'],
  ])('identifies %s by its meeting id', (link, expected) => {
    expect(normalizeConferenceLinkUrl({ conferenceLinkUrl: link })).toBe(
      expected,
    );
  });

  it('keeps the subdomain of a personal link', () => {
    expect(
      normalizeConferenceLinkUrl({
        conferenceLinkUrl: 'https://acme.zoom.us/my/ada',
      }),
    ).toBe('acme.zoom.us/my/ada');
  });
});
