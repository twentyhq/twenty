import { describe, expect, it } from 'vitest';

import { splitTextIntoLinkSegments } from '../internal/splitTextIntoLinkSegments';

describe('splitTextIntoLinkSegments', () => {
  it('splits text around a URL into text and link segments', () => {
    expect(
      splitTextIntoLinkSegments('visit https://example.com today'),
    ).toEqual([
      { type: 'text', content: 'visit ' },
      { type: 'link', content: 'https://example.com' },
      { type: 'text', content: ' today' },
    ]);
  });

  it('returns text as-is when no URLs are present', () => {
    expect(splitTextIntoLinkSegments('no links here')).toEqual([
      { type: 'text', content: 'no links here' },
    ]);
  });

  it('parses angle-bracket URLs with encoded characters', () => {
    expect(
      splitTextIntoLinkSegments(
        'Need help?<https://aka.ms/JoinTeamsMeeting?omkt=en-GB> | System reference<https://teams.microsoft.com/l/meetup-join/19%3ameeting_abc%40thread.v2>',
      ),
    ).toEqual([
      { type: 'text', content: 'Need help?<' },
      { type: 'link', content: 'https://aka.ms/JoinTeamsMeeting?omkt=en-GB' },
      { type: 'text', content: '> | System reference<' },
      {
        type: 'link',
        content:
          'https://teams.microsoft.com/l/meetup-join/19%3ameeting_abc%40thread.v2',
      },
      { type: 'text', content: '>' },
    ]);
  });

  it('strips trailing punctuation from matched URLs', () => {
    expect(
      splitTextIntoLinkSegments('see https://example.com, or this.'),
    ).toEqual([
      { type: 'text', content: 'see ' },
      { type: 'link', content: 'https://example.com' },
      { type: 'text', content: ', or this.' },
    ]);
  });

  it('returns no segments for an empty string', () => {
    expect(splitTextIntoLinkSegments('')).toEqual([]);
  });
});
