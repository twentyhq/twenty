import { isNull, isUndefined } from '@sniptt/guards';

import { type MeetingPlatform } from 'src/logic-functions/meeting-platforms/meeting-platform.type';

const MEETUP_JOIN_PATH_PATTERN =
  /^teams\.microsoft\.com\/l\/meetup-join\/([^/]+)\/(\d+)/;

const MEETUP_JOIN_LINK_PATTERN =
  /https:\/\/teams\.microsoft\.com\/l\/meetup-join\/([^/\s"'<>\\]+)\/(\d+)/i;

const SHORT_LINK_PATH_PATTERN = /^teams\.microsoft\.com\/meet\/\d+$/;

const decodeThreadId = (threadId: string): string | undefined => {
  try {
    return decodeURIComponent(threadId);
  } catch {
    return undefined;
  }
};

const findMeetupJoinLink = ({
  hostAndPath,
  description,
}: {
  hostAndPath: string;
  description: string | undefined;
}): RegExpMatchArray | null => {
  const meetupJoinPathMatch = hostAndPath.match(MEETUP_JOIN_PATH_PATTERN);

  if (!isNull(meetupJoinPathMatch)) {
    return meetupJoinPathMatch;
  }

  return SHORT_LINK_PATH_PATTERN.test(hostAndPath)
    ? (description?.match(MEETUP_JOIN_LINK_PATTERN) ?? null)
    : null;
};

export const MICROSOFT_TEAMS_MEETING_PLATFORM: MeetingPlatform = {
  joinUrlPattern:
    /https:\/\/teams\.(?:microsoft|live)\.com\/(?:l\/meetup-join|meet)\/[^\s"'<>\\]+/i,
  identifyMeeting: ({ conferenceLink: { hostAndPath }, description }) => {
    const meetupJoinLink = findMeetupJoinLink({ hostAndPath, description });

    if (isNull(meetupJoinLink)) {
      return undefined;
    }

    const [, threadId, messageId] = meetupJoinLink;
    const decodedThreadId = decodeThreadId(threadId);

    if (isUndefined(decodedThreadId)) {
      return undefined;
    }

    return `teams.microsoft.com/l/meetup-join/${encodeURIComponent(decodedThreadId).toLowerCase()}/${messageId}`;
  },
};
