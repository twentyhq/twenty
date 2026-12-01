import { isString } from '@sniptt/guards';

import { TRUNCATED_CHAT_REFERENCE_REGEX } from '@/ai/constants/truncated-chat-reference-regex.const';
import { type ChatReferenceMatch } from '@/ai/types/ChatReferenceMatch';
import { getChatReferenceSegments } from '@/ai/utils/get-chat-reference-segments.util';
import { isAgentChatAssistantReference } from '@/ai/utils/is-agent-chat-assistant-reference.util';

const getChatReferencePreviewName = ({
  reference,
  assistantDisplayName,
}: {
  reference: ChatReferenceMatch;
  assistantDisplayName: string;
}): string =>
  isAgentChatAssistantReference(reference)
    ? `@${assistantDisplayName}`
    : reference.displayName;

export const getAgentChatReferencePreviewText = ({
  text,
  assistantDisplayName,
}: {
  text: string;
  assistantDisplayName: string;
}): string =>
  getChatReferenceSegments(text.replace(TRUNCATED_CHAT_REFERENCE_REGEX, ''))
    .map((segment) =>
      isString(segment)
        ? segment
        : getChatReferencePreviewName({
            reference: segment,
            assistantDisplayName,
          }),
    )
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
