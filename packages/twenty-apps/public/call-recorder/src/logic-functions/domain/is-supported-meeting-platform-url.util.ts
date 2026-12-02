import { MEETING_PLATFORMS } from 'src/logic-functions/meeting-platforms/meeting-platforms';
import { isNonEmptyString } from 'src/logic-functions/utils/is-non-empty-string.util';

export const isSupportedMeetingPlatformUrl = (
  url: string | null | undefined,
): boolean => {
  if (!isNonEmptyString(url)) {
    return false;
  }

  return MEETING_PLATFORMS.some(({ joinUrlPattern }) =>
    joinUrlPattern.test(url),
  );
};
