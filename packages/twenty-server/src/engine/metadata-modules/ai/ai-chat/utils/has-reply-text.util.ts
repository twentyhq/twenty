import {
  type ExtendedUIMessagePart,
  isEmptyAgentChatMessagePart,
} from 'twenty-shared/ai';

export const hasReplyText = (parts: ExtendedUIMessagePart[]): boolean =>
  parts.some(
    (part) => part.type === 'text' && !isEmptyAgentChatMessagePart(part),
  );
