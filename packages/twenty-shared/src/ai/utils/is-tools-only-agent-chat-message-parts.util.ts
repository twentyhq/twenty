import { isObject } from '@sniptt/guards';
import { isToolUIPart } from 'ai';

import { type ExtendedUIMessagePart } from '../types/ExtendedUIMessagePart';
import { isEmptyAgentChatMessagePart } from './is-empty-agent-chat-message-part.util';
import { isPausingToolPart } from './is-pausing-tool-part.util';

const isSucceededToolPart = (part: ExtendedUIMessagePart): boolean =>
  isToolUIPart(part) &&
  part.state === 'output-available' &&
  !(
    isObject(part.output) &&
    'success' in part.output &&
    part.output.success === false
  );

const isQuietPart = (part: ExtendedUIMessagePart): boolean =>
  (isSucceededToolPart(part) && !isPausingToolPart(part)) ||
  part.type === 'reasoning' ||
  isEmptyAgentChatMessagePart(part);

export const isToolsOnlyAgentChatMessageParts = (
  parts: ExtendedUIMessagePart[],
): boolean => parts.some(isSucceededToolPart) && parts.every(isQuietPart);
