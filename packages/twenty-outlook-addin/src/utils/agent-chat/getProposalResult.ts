import { isNonEmptyString } from '@sniptt/guards';
import {
  PROPOSE_TOOL_CALL_TOOL_STATUSES,
  type ProposeToolCallToolResult,
} from 'twenty-shared/ai';
import { isPlainObject } from 'twenty-shared/utils';

const isProposeToolCallToolResult = (
  value: unknown,
): value is ProposeToolCallToolResult =>
  isPlainObject(value) &&
  PROPOSE_TOOL_CALL_TOOL_STATUSES.some((status) => status === value.status) &&
  isPlainObject(value.proposal) &&
  isNonEmptyString(value.proposal.toolName) &&
  isNonEmptyString(value.proposal.toolLabel) &&
  isPlainObject(value.proposal.arguments);

// propose_tool_call outputs { success, message, result }; anything else falls back to a plain tool step
export const getProposalResult = (
  output: unknown,
): ProposeToolCallToolResult | null =>
  isPlainObject(output) && isProposeToolCallToolResult(output.result)
    ? output.result
    : null;
