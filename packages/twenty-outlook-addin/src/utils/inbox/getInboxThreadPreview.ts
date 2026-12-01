import { isNonEmptyString, isString } from '@sniptt/guards';
import {
  escapeMarkdownForChatReference,
  getChatReferenceSegments,
  isAgentChatAssistantReference,
} from 'twenty-shared/ai';
import { getPlainTextFromMarkdown } from 'twenty-shared/markdown';
import { isDefined } from 'twenty-shared/utils';

import { i18n } from '../../shared/i18n';
import { stripContextBlocks } from '../agent-chat/stripContextBlocks';

// The server cuts previews at a fixed length, which can leave half a [[record:…]] token.
// Found by index rather than a regex, which CodeQL reports as slow on many brackets.
const removeTruncatedTrailingReference = (text: string) => {
  const lastReferenceStart = text.lastIndexOf('[[');

  return lastReferenceStart !== -1 && !text.includes(']', lastReferenceStart)
    ? text.slice(0, lastReferenceStart)
    : text;
};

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

  const markdown = removeTruncatedTrailingReference(
    getChatReferenceSegments(stripContextBlocks(lastMessageText))
      .map((segment) =>
        isString(segment) ? segment : getMentionLabel(segment),
      )
      .join(''),
  );

  const preview = getPlainTextFromMarkdown(markdown)
    .replace(/\s+/g, ' ')
    .trim();

  return isNonEmptyString(preview) ? preview : null;
};
