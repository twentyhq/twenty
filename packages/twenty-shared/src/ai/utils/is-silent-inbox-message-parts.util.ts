import { isObject } from '@sniptt/guards';

import { type ExtendedUIMessagePart } from '../types/ExtendedUIMessagePart';
import { isEmptyInboxMessagePart } from './is-empty-inbox-message-part.util';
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
  isEmptyInboxMessagePart(part);

export const isSilentInboxMessageParts = (
  parts: ExtendedUIMessagePart[],
): boolean =>
  parts.some(isSucceededNoReplyToolPart) && parts.every(isHiddenInSilentTurn);
