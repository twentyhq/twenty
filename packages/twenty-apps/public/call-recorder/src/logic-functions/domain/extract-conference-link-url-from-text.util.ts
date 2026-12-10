import { MEETING_PLATFORMS } from 'src/logic-functions/meeting-platforms/meeting-platforms';
import { isNonEmptyString } from 'src/logic-functions/utils/is-non-empty-string.util';

// Outlook HTML bodies encode ampersands; plain-text links can end mid-sentence.
const cleanExtractedConferenceLinkUrl = (url: string): string =>
  url.replace(/&amp;/gi, '&').replace(/[.,;:!?)\]]+$/, '');

export const extractConferenceLinkUrlFromText = (
  text: string | null | undefined,
): string | undefined => {
  if (!isNonEmptyString(text)) {
    return undefined;
  }

  for (const { joinUrlPattern } of MEETING_PLATFORMS) {
    const match = text.match(joinUrlPattern);

    if (match !== null) {
      return cleanExtractedConferenceLinkUrl(match[0]);
    }
  }

  return undefined;
};
