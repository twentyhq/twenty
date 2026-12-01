import { isUndefined } from '@sniptt/guards';

import { normalizeConferenceLinkUrl } from 'src/logic-functions/domain/normalize-conference-link-url.util';
import { isNonEmptyString } from 'src/logic-functions/utils/is-non-empty-string.util';

type ComputeRealMeetingKeyInput = {
  calendarEventId: string;
  conferenceLinkUrl: unknown;
  iCalUid: string | undefined;
  startsAt: string | undefined;
};

export const computeRealMeetingKey = ({
  calendarEventId,
  conferenceLinkUrl,
  iCalUid,
  startsAt,
}: ComputeRealMeetingKeyInput): string => {
  const normalizedConferenceLink =
    normalizeConferenceLinkUrl(conferenceLinkUrl);

  if (!isUndefined(normalizedConferenceLink)) {
    return `link:${normalizedConferenceLink}:${startsAt ?? ''}`;
  }

  if (isNonEmptyString(iCalUid)) {
    return `ical:${iCalUid}:${startsAt ?? ''}`;
  }

  return `event:${calendarEventId}`;
};
