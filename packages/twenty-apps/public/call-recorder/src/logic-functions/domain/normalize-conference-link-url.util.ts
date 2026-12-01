import { isNonEmptyString } from 'src/logic-functions/utils/is-non-empty-string.util';

const ZOOM_MEETING_ID_PATH_PATTERN =
  /^(?:[\w-]+\.)*(zoom\.us|zoomgov\.com)\/(j|s|w|wc\/join|wc)\/(\d+)(?:\/|$)/;

const WEBEX_JOIN_PAGE_PATTERN = /(?:^|\.)webex\.com\/[\w-]+\/j\.php$/;

export const normalizeConferenceLinkUrl = (
  conferenceLinkUrl: unknown,
): string | undefined => {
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

  const zoomMeetingIdMatch = hostAndPath.match(ZOOM_MEETING_ID_PATH_PATTERN);

  if (zoomMeetingIdMatch !== null) {
    const [, zoomDomain, pathKind, meetingId] = zoomMeetingIdMatch;

    return `${zoomDomain}/${pathKind === 'w' ? 'w' : 'j'}/${meetingId}`;
  }

  if (WEBEX_JOIN_PAGE_PATTERN.test(hostAndPath) && isNonEmptyString(query)) {
    const webexMeetingTrackingId = new URLSearchParams(query).get('mtid');

    return isNonEmptyString(webexMeetingTrackingId)
      ? `${hostAndPath}?mtid=${webexMeetingTrackingId}`
      : `${hostAndPath}?${query}`;
  }

  return hostAndPath;
};
