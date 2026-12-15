import { isString } from '@sniptt/guards';

import { AGENT_CHAT_PREVIEW_TEXT_MAX_LENGTH } from '@/ai/constants/agent-chat-preview-text-max-length.const';
import { type ChatReferenceMatch } from '@/ai/types/ChatReferenceMatch';
import { getChatReferenceSegments } from '@/ai/utils/get-chat-reference-segments.util';
import { isAgentChatAssistantReference } from '@/ai/utils/is-agent-chat-assistant-reference.util';
import { removeTruncatedChatReference } from '@/ai/utils/remove-truncated-chat-reference.util';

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
  getChatReferenceSegments(
    removeTruncatedChatReference(
      text.slice(0, AGENT_CHAT_PREVIEW_TEXT_MAX_LENGTH),
    ),
  )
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
