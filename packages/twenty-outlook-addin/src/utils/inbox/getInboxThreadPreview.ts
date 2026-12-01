import { isNonEmptyString, isString } from '@sniptt/guards';
import { getChatReferenceSegments } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { stripOutlookContextBlock } from '../email/stripOutlookContextBlock';

// The last message may start with an Outlook context block and mention records as [[record:…]] tokens
export const getInboxThreadPreview = (
  lastMessageText: string | null,
): string | null => {
  if (!isDefined(lastMessageText)) {
    return null;
  }

  const preview = getChatReferenceSegments(
    stripOutlookContextBlock(lastMessageText),
  )
    .map((segment) => (isString(segment) ? segment : segment.displayName))
    .join('')
    .replace(/\s+/g, ' ')
    .trim();

  return isNonEmptyString(preview) ? preview : null;
};
