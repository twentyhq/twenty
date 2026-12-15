import { isNonEmptyString } from '@sniptt/guards';

import { type ExtendedUIMessagePart } from '../types/ExtendedUIMessagePart';

export const isEmptyAgentChatMessagePart = (
  part: ExtendedUIMessagePart,
): boolean =>
  part.type === 'step-start' ||
  part.type === 'data-thread-title' ||
  (part.type === 'text' && !isNonEmptyString(part.text.trim()));
