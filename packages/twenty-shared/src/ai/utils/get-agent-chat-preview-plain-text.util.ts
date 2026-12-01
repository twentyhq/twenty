import { isString } from '@sniptt/guards';

import { TRUNCATED_CHAT_REFERENCE_REGEX } from '@/ai/constants/truncated-chat-reference-regex.const';
import { type ChatReferenceMatch } from '@/ai/types/ChatReferenceMatch';
import { getChatReferenceSegments } from '@/ai/utils/get-chat-reference-segments.util';
import { isAgentChatAssistantReference } from '@/ai/utils/is-agent-chat-assistant-reference.util';
import { getPlainTextFromMarkdown } from '@/markdown/utils/get-plain-text-from-markdown.util';

const AGENT_CHAT_PREVIEW_MARKDOWN_MAX_LENGTH = 1_000;

const CHAT_REFERENCE_PLACEHOLDER_START = '\uE000';
const CHAT_REFERENCE_PLACEHOLDER_END = '\uE001';
const CHAT_REFERENCE_PLACEHOLDER_MARKER_REGEX = new RegExp(
  `[${CHAT_REFERENCE_PLACEHOLDER_START}${CHAT_REFERENCE_PLACEHOLDER_END}]`,
  'g',
);

const cutAgentChatPreviewMarkdown = (markdown: string): string =>
  markdown.length > AGENT_CHAT_PREVIEW_MARKDOWN_MAX_LENGTH
    ? markdown
        .slice(0, AGENT_CHAT_PREVIEW_MARKDOWN_MAX_LENGTH)
        .replace(TRUNCATED_CHAT_REFERENCE_REGEX, '')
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
        isString(segment)
          ? plainText
          : plainText.split(getChatReferencePlaceholder(segmentIndex)).join(
              getChatReferenceDisplayName({
                reference: segment,
                assistantDisplayName,
              }),
            ),
      getPlainTextFromMarkdown(markdownWithPlaceholders),
    )
    .replace(/\s+/g, ' ')
    .trim();
};
