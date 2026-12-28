import { isString } from '@sniptt/guards';

import { INBOX_PREVIEW_TEXT_MAX_LENGTH } from '@/ai/constants/inbox-preview-text-max-length.const';
import { type ChatReferenceMatch } from '@/ai/types/ChatReferenceMatch';
import { getChatReferenceSegments } from '@/ai/utils/get-chat-reference-segments.util';
import { isInboxAssistantReference } from '@/ai/utils/is-inbox-assistant-reference.util';
import { removeTruncatedChatReference } from '@/ai/utils/remove-truncated-chat-reference.util';
import { getPlainTextFromMarkdown } from '@/markdown/utils/get-plain-text-from-markdown.util';

const CHAT_REFERENCE_PLACEHOLDER_START = '\uE000';
const CHAT_REFERENCE_PLACEHOLDER_END = '\uE001';
const CHAT_REFERENCE_PLACEHOLDER_MARKER_REGEX = new RegExp(
  `[${CHAT_REFERENCE_PLACEHOLDER_START}${CHAT_REFERENCE_PLACEHOLDER_END}]`,
  'g',
);
const CHAT_REFERENCE_BEFORE_WORD_OR_REFERENCE_REGEX = new RegExp(
  `${CHAT_REFERENCE_PLACEHOLDER_END}(?=[\\p{L}\\p{N}${CHAT_REFERENCE_PLACEHOLDER_START}])`,
  'gu',
);

const cutInboxPreviewMarkdown = (markdown: string): string =>
  markdown.length > INBOX_PREVIEW_TEXT_MAX_LENGTH
    ? removeTruncatedChatReference(
        markdown.slice(0, INBOX_PREVIEW_TEXT_MAX_LENGTH),
      )
    : markdown;

const removeChatReferencePlaceholderMarkers = (text: string): string =>
  text.replace(CHAT_REFERENCE_PLACEHOLDER_MARKER_REGEX, '');

const getChatReferencePlaceholder = (segmentIndex: number): string =>
  `${CHAT_REFERENCE_PLACEHOLDER_START}${segmentIndex}${CHAT_REFERENCE_PLACEHOLDER_END}`;

const getChatReferenceDisplayName = ({
  reference,
  assistantDisplayName,
}: {
  reference: ChatReferenceMatch;
  assistantDisplayName: string;
}): string =>
  removeChatReferencePlaceholderMarkers(
    isInboxAssistantReference(reference)
      ? `@${assistantDisplayName}`
      : reference.displayName,
  );

const replaceChatReferencePlaceholder = ({
  plainText,
  segment,
  segmentIndex,
  assistantDisplayName,
}: {
  plainText: string;
  segment: string | ChatReferenceMatch;
  segmentIndex: number;
  assistantDisplayName: string;
}): string => {
  if (isString(segment)) {
    return plainText;
  }

  return plainText
    .split(getChatReferencePlaceholder(segmentIndex))
    .join(
      getChatReferenceDisplayName({ reference: segment, assistantDisplayName }),
    );
};

export const getInboxPreviewPlainText = ({
  markdown,
  assistantDisplayName,
}: {
  markdown: string;
  assistantDisplayName: string;
}): string => {
  const segments = getChatReferenceSegments(cutInboxPreviewMarkdown(markdown));

  const markdownWithPlaceholders = segments
    .map((segment, segmentIndex) =>
      isString(segment)
        ? removeChatReferencePlaceholderMarkers(segment)
        : getChatReferencePlaceholder(segmentIndex),
    )
    .join('');

  const plainTextWithPlaceholders = getPlainTextFromMarkdown(
    markdownWithPlaceholders,
  ).replace(CHAT_REFERENCE_BEFORE_WORD_OR_REFERENCE_REGEX, '$& ');

  return segments
    .reduce<string>(
      (plainText, segment, segmentIndex) =>
        replaceChatReferencePlaceholder({
          plainText,
          segment,
          segmentIndex,
          assistantDisplayName,
        }),
      plainTextWithPlaceholders,
    )
    .replace(/\s+/g, ' ')
    .trim();
};
