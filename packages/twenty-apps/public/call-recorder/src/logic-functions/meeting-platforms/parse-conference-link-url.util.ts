import { type NormalizedConferenceLink } from 'src/logic-functions/meeting-platforms/normalized-conference-link.type';
import { isNonEmptyString } from 'src/logic-functions/utils/is-non-empty-string.util';

export const parseConferenceLinkUrl = (
  conferenceLinkUrl: string,
): NormalizedConferenceLink | undefined => {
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

  if (!isNonEmptyString(hostAndPath)) {
    return undefined;
  }

  return {
    hostAndPath,
    query:
      queryStartIndex === -1 ? '' : withoutFragment.slice(queryStartIndex + 1),
  };
};
