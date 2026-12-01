import { isNonEmptyString, isString } from '@sniptt/guards';
import {
  escapeMarkdownForChatReference,
  getChatReferenceSegments,
  isAgentChatAssistantReference,
} from 'twenty-shared/ai';
import { getPlainTextFromMarkdown } from 'twenty-shared/markdown';
import { isDefined } from 'twenty-shared/utils';

import { i18n } from '../../shared/i18n';
import { stripOutlookContextBlock } from '../email/stripOutlookContextBlock';

// The server cuts previews at a fixed length, which can leave half a [[record:…]] token
const TRUNCATED_TRAILING_CHAT_REFERENCE_PATTERN = /\[\[[^\]]*$/;

// Names are escaped before the markdown is read, so a name such as "A*B Corp" keeps its characters
const getMentionLabel = (
  segment: Exclude<ReturnType<typeof getChatReferenceSegments>[number], string>,
) =>
  escapeMarkdownForChatReference(
    isAgentChatAssistantReference(segment)
      ? `@${i18n._('Assistant')}`
      : segment.displayName,
  );

export const getInboxThreadPreview = (
  lastMessageText: string | null,
): string | null => {
  if (!isDefined(lastMessageText)) {
    return null;
  }

  const markdown = getChatReferenceSegments(
    stripOutlookContextBlock(lastMessageText),
  )
    .map((segment) => (isString(segment) ? segment : getMentionLabel(segment)))
    .join('')
    .replace(TRUNCATED_TRAILING_CHAT_REFERENCE_PATTERN, '');

  const preview = getPlainTextFromMarkdown(markdown)
    .replace(/\s+/g, ' ')
    .trim();

  return isNonEmptyString(preview) ? preview : null;
};
