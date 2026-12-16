import { type MeetingPlatform } from 'src/logic-functions/meeting-platforms/meeting-platform.type';
import { isNonEmptyString } from 'src/logic-functions/utils/is-non-empty-string.util';

const WEBEX_JOIN_PAGE_PATTERN = /(?:^|\.)webex\.com\/[\w-]+\/j\.php$/;

export const WEBEX_MEETING_PLATFORM: MeetingPlatform = {
  joinUrlPattern:
    /https:\/\/(?:[\w-]+\.)*webex\.com\/(?:meet\/|join\/|[\w-]+\/j\.php\?)[^\s"'<>\\]+/i,
  identifyMeeting: ({ conferenceLink: { hostAndPath, query } }) => {
    if (
      !WEBEX_JOIN_PAGE_PATTERN.test(hostAndPath) ||
      !isNonEmptyString(query)
    ) {
      return undefined;
    }

    const webexMeetingTrackingId = new URLSearchParams(query).get('mtid');

    return isNonEmptyString(webexMeetingTrackingId)
      ? `${hostAndPath}?mtid=${webexMeetingTrackingId}`
      : `${hostAndPath}?${query}`;
  },
};
