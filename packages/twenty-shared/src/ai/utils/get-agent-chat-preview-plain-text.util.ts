import { isString } from '@sniptt/guards';

import { TRUNCATED_CHAT_REFERENCE_REGEX } from '@/ai/constants/truncated-chat-reference-regex.const';
import { type ChatReferenceMatch } from '@/ai/types/ChatReferenceMatch';
import { getChatReferenceSegments } from '@/ai/utils/get-chat-reference-segments.util';
import { isAgentChatAssistantReference } from '@/ai/utils/is-agent-chat-assistant-reference.util';
import { getPlainTextFromMarkdown } from '@/markdown/utils/get-plain-text-from-markdown.util';
import { isDefined } from '@/utils/validation/isDefined';

const AGENT_CHAT_PREVIEW_MARKDOWN_MAX_LENGTH = 1_000;

const CHAT_REFERENCE_PLACEHOLDER_START = '\uE000';
const CHAT_REFERENCE_PLACEHOLDER_END = '\uE001';
const CHAT_REFERENCE_PLACEHOLDER_REGEX = new RegExp(
  `${CHAT_REFERENCE_PLACEHOLDER_START}(\\d+)${CHAT_REFERENCE_PLACEHOLDER_END}`,
  'g',
);

const cutAgentChatPreviewMarkdown = (markdown: string): string =>
  markdown.length > AGENT_CHAT_PREVIEW_MARKDOWN_MAX_LENGTH
    ? markdown
        .slice(0, AGENT_CHAT_PREVIEW_MARKDOWN_MAX_LENGTH)
        .replace(TRUNCATED_CHAT_REFERENCE_REGEX, '')
    : markdown;

const getChatReferenceDisplayName = ({
  reference,
  assistantDisplayName,
}: {
  reference: ChatReferenceMatch;
  assistantDisplayName: string;
}): string =>
  isAgentChatAssistantReference(reference)
    ? `@${assistantDisplayName}`
    : reference.displayName;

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
    .map((segment, index) =>
      isString(segment)
        ? segment
        : `${CHAT_REFERENCE_PLACEHOLDER_START}${index}${CHAT_REFERENCE_PLACEHOLDER_END}`,
    )
    .join('');

  return getPlainTextFromMarkdown(markdownWithPlaceholders).replace(
    CHAT_REFERENCE_PLACEHOLDER_REGEX,
    (_placeholder, index: string) => {
      const segment = segments[Number(index)];

      return !isDefined(segment) || isString(segment)
        ? ''
        : getChatReferenceDisplayName({
            reference: segment,
            assistantDisplayName,
          });
    },
  );
};
