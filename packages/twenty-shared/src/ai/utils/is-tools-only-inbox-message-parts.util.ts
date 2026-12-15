import { isObject } from '@sniptt/guards';
import { isToolUIPart } from 'ai';

import { type ExtendedUIMessagePart } from '../types/ExtendedUIMessagePart';
import { isEmptyInboxMessagePart } from './is-empty-inbox-message-part.util';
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
  isEmptyInboxMessagePart(part);

export const isToolsOnlyInboxMessageParts = (
  parts: ExtendedUIMessagePart[],
): boolean => parts.some(isSucceededToolPart) && parts.every(isQuietPart);
