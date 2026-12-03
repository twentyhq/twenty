import { isNull } from '@sniptt/guards';

import { type MeetingPlatform } from 'src/logic-functions/meeting-platforms/meeting-platform.type';

const ZOOM_MEETING_ID_PATH_PATTERN =
  /^(?:[\w-]+\.)*(zoom\.us|zoomgov\.com)\/(j|s|w|wc\/join|wc)\/(\d+)(?:\/|$)/;

export const ZOOM_MEETING_PLATFORM: MeetingPlatform = {
  joinUrlPattern:
    /https:\/\/(?:[\w-]+\.)*(?:zoom\.us|zoomgov\.com)\/(?:j|my|s|w|wc\/join)\/[^\s"'<>\\]+/i,
  identifyMeeting: ({ conferenceLink: { hostAndPath } }) => {
    const zoomMeetingIdMatch = hostAndPath.match(ZOOM_MEETING_ID_PATH_PATTERN);

    if (isNull(zoomMeetingIdMatch)) {
      return undefined;
    }

    const [, zoomDomain, pathKind, meetingId] = zoomMeetingIdMatch;

    return `${zoomDomain}/${pathKind === 'w' ? 'w' : 'j'}/${meetingId}`;
  },
};
