import { isNonEmptyString } from '@sniptt/guards';

import { type ExtendedUIMessagePart } from '../types/ExtendedUIMessagePart';

const isInvisiblePart = (part: ExtendedUIMessagePart): boolean =>
  part.type === 'step-start' ||
  part.type === 'reasoning' ||
  part.type === 'data-thread-title' ||
  (part.type === 'text' && !isNonEmptyString(part.text));

export const isEmptyAgentChatMessageParts = (
  parts: ExtendedUIMessagePart[],
): boolean => parts.every(isInvisiblePart);
