import { describe, expect, it } from 'vitest';

import { extractConferenceLinkUrlFromText } from 'src/logic-functions/domain/extract-conference-link-url-from-text.util';

describe('extractConferenceLinkUrlFromText', () => {
  it.each([
    [
      'extracts a Zoom link from an HTML body and decodes &amp;',
      '<div><a href="https://us02web.zoom.us/j/81234567890?pwd=aBcDeF123&amp;uname=Felix">Join Zoom Meeting</a></div>',
      'https://us02web.zoom.us/j/81234567890?pwd=aBcDeF123&uname=Felix',
    ],
    [
      'strips trailing sentence punctuation',
      'Join here: https://zoom.us/j/81234567890.',
      'https://zoom.us/j/81234567890',
    ],
    [
      'prefers a Zoom link over a Google Meet link when both are present',
      'Video call: https://meet.google.com/abc-defg-hij\nJoin Zoom Meeting\nhttps://zoom.us/j/81234567890',
      'https://zoom.us/j/81234567890',
    ],
  ])('%s', (_label, text, expectedUrl) => {
    expect(extractConferenceLinkUrlFromText(text)).toBe(expectedUrl);
  });

  it.each([
    [
      'a non-conferencing URL',
      'Agenda: https://docs.google.com/document/d/abc',
    ],
    ['plain text without links', 'Conference Room A'],
    ['an empty string', ''],
    ['a blank string', '   '],
  ])('returns undefined for %s', (_label, text) => {
    expect(extractConferenceLinkUrlFromText(text)).toBeUndefined();
  });

  it('returns undefined for null and undefined', () => {
    expect(extractConferenceLinkUrlFromText(null)).toBeUndefined();
    expect(extractConferenceLinkUrlFromText(undefined)).toBeUndefined();
  });
});
