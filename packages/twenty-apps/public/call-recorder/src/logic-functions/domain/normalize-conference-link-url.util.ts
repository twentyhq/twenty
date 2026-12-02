import { isUndefined } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { MEETING_PLATFORMS } from 'src/logic-functions/meeting-platforms/meeting-platforms';
import { parseConferenceLinkUrl } from 'src/logic-functions/meeting-platforms/parse-conference-link-url.util';
import { isNonEmptyString } from 'src/logic-functions/utils/is-non-empty-string.util';

export const normalizeConferenceLinkUrl = (
  conferenceLinkUrl: unknown,
): string | undefined => {
  if (!isNonEmptyString(conferenceLinkUrl)) {
    return undefined;
  }

  const conferenceLink = parseConferenceLinkUrl(conferenceLinkUrl);

  if (isUndefined(conferenceLink)) {
    return undefined;
  }

  for (const { identifyMeeting } of MEETING_PLATFORMS) {
    const meetingIdentity = identifyMeeting?.(conferenceLink);

    if (isDefined(meetingIdentity)) {
      return meetingIdentity;
    }
  }

  return conferenceLink.hostAndPath;
};
