import {
  type ExtendedUIMessagePart,
  isEmptyInboxMessagePart,
} from 'twenty-shared/ai';

export const hasReplyText = (parts: ExtendedUIMessagePart[]): boolean =>
  parts.some((part) => part.type === 'text' && !isEmptyInboxMessagePart(part));
