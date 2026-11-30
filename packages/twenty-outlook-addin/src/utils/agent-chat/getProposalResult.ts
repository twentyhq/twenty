import { isObject } from '@sniptt/guards';
import { type ProposeToolCallToolResult } from 'twenty-shared/ai';

// propose_tool_call outputs { success, message, result }; anything else is a failed proposal
export const getProposalResult = (
  output: unknown,
): ProposeToolCallToolResult | null => {
  if (!isObject(output) || !('result' in output) || !isObject(output.result)) {
    return null;
  }

  const result = output.result as Partial<ProposeToolCallToolResult>;

  return result.status !== undefined && result.proposal !== undefined
    ? (result as ProposeToolCallToolResult)
    : null;
};
