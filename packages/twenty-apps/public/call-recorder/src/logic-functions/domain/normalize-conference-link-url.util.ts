import { isDefined } from 'twenty-sdk/utils';

import { MEETING_PLATFORMS } from 'src/logic-functions/meeting-platforms/meeting-platforms';
import { isNonEmptyString } from 'src/logic-functions/utils/is-non-empty-string.util';

export const normalizeConferenceLinkUrl = ({
  conferenceLinkUrl,
  description,
}: {
  conferenceLinkUrl: unknown;
  description?: string;
}): string | undefined => {
  if (!isNonEmptyString(conferenceLinkUrl)) {
    return undefined;
  }

  const [withoutFragment] = conferenceLinkUrl
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('#');
  const queryStartIndex = withoutFragment.indexOf('?');
  const hostAndPath = (
    queryStartIndex === -1
      ? withoutFragment
      : withoutFragment.slice(0, queryStartIndex)
  ).replace(/\/+$/, '');
  const query =
    queryStartIndex === -1 ? '' : withoutFragment.slice(queryStartIndex + 1);

  if (!isNonEmptyString(hostAndPath)) {
    return undefined;
  }

  for (const { identifyMeeting } of MEETING_PLATFORMS) {
    const meetingIdentity = identifyMeeting?.({
      conferenceLink: { hostAndPath, query },
      description,
    });

    if (isDefined(meetingIdentity)) {
      return meetingIdentity;
    }
  }

  return hostAndPath;
};
