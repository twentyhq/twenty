import { isString } from '@sniptt/guards';

import { AGENT_CHAT_PREVIEW_TEXT_MAX_LENGTH } from '@/ai/constants/agent-chat-preview-text-max-length.const';
import { type ChatReferenceMatch } from '@/ai/types/ChatReferenceMatch';
import { getChatReferenceSegments } from '@/ai/utils/get-chat-reference-segments.util';
import { isAgentChatAssistantReference } from '@/ai/utils/is-agent-chat-assistant-reference.util';
import { removeTruncatedChatReference } from '@/ai/utils/remove-truncated-chat-reference.util';
import { getPlainTextFromMarkdown } from '@/markdown/utils/get-plain-text-from-markdown.util';

const CHAT_REFERENCE_PLACEHOLDER_START = '\uE000';
const CHAT_REFERENCE_PLACEHOLDER_END = '\uE001';
const CHAT_REFERENCE_PLACEHOLDER_MARKER_REGEX = new RegExp(
  `[${CHAT_REFERENCE_PLACEHOLDER_START}${CHAT_REFERENCE_PLACEHOLDER_END}]`,
  'g',
);

const cutAgentChatPreviewMarkdown = (markdown: string): string =>
  markdown.length > AGENT_CHAT_PREVIEW_TEXT_MAX_LENGTH
    ? removeTruncatedChatReference(
        markdown.slice(0, AGENT_CHAT_PREVIEW_TEXT_MAX_LENGTH),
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
    isAgentChatAssistantReference(reference)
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

export const getAgentChatPreviewPlainText = ({
  markdown,
  assistantDisplayName,
}: {
  markdown: string;
  assistantDisplayName: string;
}): string => {
  const segments = getChatReferenceSegments(
    cutAgentChatPreviewMarkdown(markdown),
  );

  const markdownWithPlaceholders = segments
    .map((segment, segmentIndex) =>
      isString(segment)
        ? removeChatReferencePlaceholderMarkers(segment)
        : getChatReferencePlaceholder(segmentIndex),
    )
    .join('');

  return segments
    .reduce<string>(
      (plainText, segment, segmentIndex) =>
        replaceChatReferencePlaceholder({
          plainText,
          segment,
          segmentIndex,
          assistantDisplayName,
        }),
      getPlainTextFromMarkdown(markdownWithPlaceholders),
    )
    .replace(/\s+/g, ' ')
    .trim();
};
