import { describe, expect, it } from 'vitest';

import { parseConferenceLinkUrl } from 'src/logic-functions/meeting-platforms/parse-conference-link-url.util';

describe('parseConferenceLinkUrl', () => {
  it.each([
    [
      'strips the protocol and splits off the query',
      'https://zoom.us/j/123?pwd=abc#section',
      { hostAndPath: 'zoom.us/j/123', query: 'pwd=abc' },
    ],
    [
      'strips www and lowercases',
      'HTTPS://WWW.Meet.Example.com/Customer-Sync',
      { hostAndPath: 'meet.example.com/customer-sync', query: '' },
    ],
    [
      'strips trailing slashes',
      'https://meet.example.com/customer-sync///',
      { hostAndPath: 'meet.example.com/customer-sync', query: '' },
    ],
    [
      'drops a fragment that comes before a question mark',
      'http://meet.example.com/room#anchor?not=query',
      { hostAndPath: 'meet.example.com/room', query: '' },
    ],
  ])('%s', (_label, conferenceLinkUrl, expected) => {
    expect(parseConferenceLinkUrl(conferenceLinkUrl)).toEqual(expected);
  });

  it.each(['', '   ', 'https://', 'https://#fragment', 'https://www.'])(
    'returns undefined for %j',
    (conferenceLinkUrl) => {
      expect(parseConferenceLinkUrl(conferenceLinkUrl)).toBeUndefined();
    },
  );
});
