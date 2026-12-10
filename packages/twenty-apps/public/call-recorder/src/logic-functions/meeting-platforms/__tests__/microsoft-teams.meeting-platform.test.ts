import { describe, expect, it } from 'vitest';

import { extractConferenceLinkUrlFromText } from 'src/logic-functions/domain/extract-conference-link-url-from-text.util';
import { isSupportedMeetingPlatformUrl } from 'src/logic-functions/domain/is-supported-meeting-platform-url.util';
import { normalizeConferenceLinkUrl } from 'src/logic-functions/domain/normalize-conference-link-url.util';

const MEETUP_JOIN_LINK =
  'https://teams.microsoft.com/l/meetup-join/19%3ameeting_ZmFrZVRocmVhZElk%40thread.v2/0?context=%7b%22Tid%22%3a%22tenant%22%7d';
const SHORT_LINK = 'https://teams.microsoft.com/meet/12345678901234?p=passcode';
const INVITATION_DESCRIPTION = [
  'Microsoft Teams meeting',
  `Join: ${SHORT_LINK}`,
  'Meeting ID: 123 456 789 012 34',
  `Need help?<https://aka.ms/JoinTeamsMeeting?omkt=en-US> | System reference<${MEETUP_JOIN_LINK}>`,
].join('\n');
const MEETING_IDENTITY =
  'teams.microsoft.com/l/meetup-join/19%3ameeting_zmfrzvrocmvhzelk%40thread.v2/0';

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
      normalizeConferenceLinkUrl({
        conferenceLinkUrl:
          'https://teams.microsoft.com/l/meetup-join/19%3ameeting_abc%40thread.v2/0?context=%7b%7d',
      }),
    ).toBe('teams.microsoft.com/l/meetup-join/19%3ameeting_abc%40thread.v2/0');
  });

  it('identifies a meetup-join link by its thread id', () => {
    expect(
      normalizeConferenceLinkUrl({ conferenceLinkUrl: MEETUP_JOIN_LINK }),
    ).toBe(MEETING_IDENTITY);
  });

  it('identifies a meetup-join link the same way whether its thread id is encoded or not', () => {
    expect(
      normalizeConferenceLinkUrl({
        conferenceLinkUrl:
          'https://teams.microsoft.com/l/meetup-join/19:meeting_ZmFrZVRocmVhZElk@thread.v2/0',
      }),
    ).toBe(MEETING_IDENTITY);
  });

  it('identifies a short link by the thread id in its description', () => {
    expect(
      normalizeConferenceLinkUrl({
        conferenceLinkUrl: SHORT_LINK,
        description: INVITATION_DESCRIPTION,
      }),
    ).toBe(MEETING_IDENTITY);
  });

  it.each([
    ['no description', undefined],
    ['a description without a meetup-join link', `Join: ${SHORT_LINK}`],
  ])('keeps a short link as is with %s', (_label, description) => {
    expect(
      normalizeConferenceLinkUrl({
        conferenceLinkUrl: SHORT_LINK,
        description: description,
      }),
    ).toBe('teams.microsoft.com/meet/12345678901234');
  });

  it('keeps the generic key of a meetup-join link whose thread id cannot be decoded', () => {
    expect(
      normalizeConferenceLinkUrl({
        conferenceLinkUrl:
          'https://teams.microsoft.com/l/meetup-join/19%3ameeting_abc%E0%A4%A%40thread.v2/0',
      }),
    ).toBe(
      'teams.microsoft.com/l/meetup-join/19%3ameeting_abc%e0%a4%a%40thread.v2/0',
    );
  });

  it('ignores the description of a personal Teams link', () => {
    expect(
      normalizeConferenceLinkUrl({
        conferenceLinkUrl: 'https://teams.live.com/meet/9876543210?p=passcode',
        description: INVITATION_DESCRIPTION,
      }),
    ).toBe('teams.live.com/meet/9876543210');
  });
});
