import { CHAT_REFERENCE_BODY_PATTERN } from '@/ai/constants/chat-reference-body-pattern.const';
import { CHAT_REFERENCE_IDENTITY_SHAPE_BY_KIND } from '@/ai/constants/chat-reference-identity-shape-by-kind.const';

const TRUNCATED_CHAT_REFERENCE_REGEX = new RegExp(
  `^\\[\\[(?:${Object.keys(CHAT_REFERENCE_IDENTITY_SHAPE_BY_KIND).join('|')}):${CHAT_REFERENCE_BODY_PATTERN}(?:\\[[^\\[\\]\\n\\r]*)?$`,
);

export const removeTruncatedChatReference = (text: string): string => {
  const lastChatReferenceStartIndex = text.lastIndexOf('[[');

  if (
    lastChatReferenceStartIndex === -1 ||
    !TRUNCATED_CHAT_REFERENCE_REGEX.test(
      text.slice(lastChatReferenceStartIndex),
    )
  ) {
    return text;
  }

  return text.slice(0, lastChatReferenceStartIndex);
};
