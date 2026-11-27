import { isToolUIPart } from 'ai';
import { type ExtendedUIMessagePart } from 'twenty-shared/ai';
import { isPlainObject } from 'twenty-shared/utils';

export const isQueuedToolCallPart = (part: ExtendedUIMessagePart): boolean =>
  isToolUIPart(part) &&
  isPlainObject(part.output) &&
  isPlainObject(part.output.result) &&
  part.output.result.status === 'queued';
