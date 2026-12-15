import { isString } from '@sniptt/guards';

import { INBOX_PREVIEW_TEXT_MAX_LENGTH } from '@/ai/constants/inbox-preview-text-max-length.const';
import { type ChatReferenceMatch } from '@/ai/types/ChatReferenceMatch';
import { getChatReferenceSegments } from '@/ai/utils/get-chat-reference-segments.util';
import { isInboxAssistantReference } from '@/ai/utils/is-inbox-assistant-reference.util';
import { removeTruncatedChatReference } from '@/ai/utils/remove-truncated-chat-reference.util';

const getChatReferencePreviewName = ({
  reference,
  assistantDisplayName,
}: {
  reference: ChatReferenceMatch;
  assistantDisplayName: string;
}): string =>
  isInboxAssistantReference(reference)
    ? `@${assistantDisplayName}`
    : reference.displayName;

export const getInboxReferencePreviewText = ({
  text,
  assistantDisplayName,
}: {
  text: string;
  assistantDisplayName: string;
}): string =>
  getChatReferenceSegments(
    removeTruncatedChatReference(text.slice(0, INBOX_PREVIEW_TEXT_MAX_LENGTH)),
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
