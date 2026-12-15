import { isObject } from '@sniptt/guards';

import { type ExtendedUIMessagePart } from '../types/ExtendedUIMessagePart';
import { isEmptyAgentChatMessagePart } from './is-empty-agent-chat-message-part.util';
import { isNoReplyToolPart } from './is-no-reply-tool-part.util';

const isSucceededNoReplyToolPart = (part: ExtendedUIMessagePart): boolean =>
  isNoReplyToolPart(part) &&
  part.state === 'output-available' &&
  isObject(part.output) &&
  'success' in part.output &&
  part.output.success === true;

const isHiddenInSilentTurn = (part: ExtendedUIMessagePart): boolean =>
  isNoReplyToolPart(part) ||
  part.type === 'reasoning' ||
  isEmptyAgentChatMessagePart(part);

export const isSilentAgentChatMessageParts = (
  parts: ExtendedUIMessagePart[],
): boolean =>
  parts.some(isSucceededNoReplyToolPart) && parts.every(isHiddenInSilentTurn);
