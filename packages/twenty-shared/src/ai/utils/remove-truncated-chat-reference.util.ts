import { CHAT_REFERENCE_BODY_PATTERN } from '@/ai/constants/chat-reference-body-pattern.const';
import { CHAT_REFERENCE_IDENTITY_SHAPE_BY_KIND } from '@/ai/constants/chat-reference-identity-shape-by-kind.const';

const KNOWN_KIND_CHAT_REFERENCE_START_PATTERN = `(?:${Object.keys(CHAT_REFERENCE_IDENTITY_SHAPE_BY_KIND).join('|')}):${CHAT_REFERENCE_BODY_PATTERN}`;

const LEGACY_RECORD_CHAT_REFERENCE_START_PATTERN = `[a-zA-Z][a-zA-Z0-9]*:[0-9a-f-]*(?::${CHAT_REFERENCE_BODY_PATTERN})?`;

const TRUNCATED_CHAT_REFERENCE_REGEX = new RegExp(
  `^\\[\\[(?:${KNOWN_KIND_CHAT_REFERENCE_START_PATTERN}|${LEGACY_RECORD_CHAT_REFERENCE_START_PATTERN})(?:\\[[^\\[\\]\\n\\r]*)?\\]?$`,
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
