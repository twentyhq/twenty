import { getToolName, isToolUIPart } from 'ai';
import {
  type ExtendedUIMessagePart,
  PROPOSE_TOOL_CALL_TOOL_NAME,
} from 'twenty-shared/ai';
import { isPlainObject } from 'twenty-shared/utils';

export const isQueuedToolCallPart = (part: ExtendedUIMessagePart): boolean =>
  isToolUIPart(part) &&
  getToolName(part) === PROPOSE_TOOL_CALL_TOOL_NAME &&
  isPlainObject(part.output) &&
  isPlainObject(part.output.result) &&
  part.output.result.status === 'queued';
