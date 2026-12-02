import { describe, expect, it } from 'vitest';

import { normalizeConferenceLinkUrl } from 'src/logic-functions/domain/normalize-conference-link-url.util';

describe('normalizeConferenceLinkUrl', () => {
  it.each([
    ['https://zoom.us/j/123456789?pwd=abc', 'zoom.us/j/123456789'],
    ['https://us02web.zoom.us/j/123456789?pwd=abc', 'zoom.us/j/123456789'],
    ['https://acme.zoom.us/j/123456789', 'zoom.us/j/123456789'],
    ['https://us02web.zoom.us/s/123456789?zak=token', 'zoom.us/j/123456789'],
    ['https://zoom.us/wc/join/123456789', 'zoom.us/j/123456789'],
    ['https://zoom.us/wc/123456789/join', 'zoom.us/j/123456789'],
    ['https://us06web.zoom.us/w/987654321?tk=token', 'zoom.us/w/987654321'],
    ['https://agency.zoomgov.com/j/123456789', 'zoomgov.com/j/123456789'],
  ])('reduces the Zoom link %s to its meeting id', (link, expected) => {
    expect(normalizeConferenceLinkUrl(link)).toBe(expected);
  });

  it('keeps the subdomain of a Zoom personal link', () => {
    expect(normalizeConferenceLinkUrl('https://acme.zoom.us/my/ada')).toBe(
      'acme.zoom.us/my/ada',
    );
  });

  it('keeps the meeting tracking id of a Webex join page', () => {
    expect(
      normalizeConferenceLinkUrl(
        'https://acme.webex.com/acme/j.php?MTID=m0a1b2c3d&sid=123',
      ),
    ).toBe('acme.webex.com/acme/j.php?mtid=m0a1b2c3d');
  });

  it('tells apart two Webex meetings on the same site', () => {
    expect(
      normalizeConferenceLinkUrl(
        'https://acme.webex.com/acme/j.php?MTID=m0a1b2c3d',
      ),
    ).not.toBe(
      normalizeConferenceLinkUrl(
        'https://acme.webex.com/acme/j.php?MTID=m9f8e7d6c',
      ),
    );
  });

  it('keeps the whole query of a Webex join page without a meeting tracking id', () => {
    expect(
      normalizeConferenceLinkUrl('https://acme.webex.com/acme/j.php?ED=42'),
    ).toBe('acme.webex.com/acme/j.php?ed=42');
  });

  it('drops the query of a Webex personal room link', () => {
    expect(
      normalizeConferenceLinkUrl(
        'https://acme.webex.com/meet/ada?launchApp=true',
      ),
    ).toBe('acme.webex.com/meet/ada');
  });

  it('drops the context of a Teams link', () => {
    expect(
      normalizeConferenceLinkUrl(
        'https://teams.microsoft.com/l/meetup-join/19%3ameeting_abc%40thread.v2/0?context=%7b%7d',
      ),
    ).toBe('teams.microsoft.com/l/meetup-join/19%3ameeting_abc%40thread.v2/0');
  });

  it.each([undefined, 42, '', '   ', 'https://', 'https://#fragment'])(
    'returns undefined for %j',
    (conferenceLinkUrl) => {
      expect(normalizeConferenceLinkUrl(conferenceLinkUrl)).toBeUndefined();
    },
  );
});
