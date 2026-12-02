import { getToolName, isToolUIPart } from 'ai';
import {
  type ExtendedUIMessage,
  type ExtendedUIMessagePart,
  PROPOSE_TOOL_CALL_TOOL_NAME,
  type ProposeToolCallToolResult,
  type ProposedToolCall,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { parsePendingToolCall } from '@/ai-chat/tool-calls/utils/parsePendingToolCall';

type AiChatPendingToolCallApproval = {
  toolCallId: string;
  proposal: ProposedToolCall;
};

const parsePendingToolCallApproval = (
  part: ExtendedUIMessagePart,
): AiChatPendingToolCallApproval | null => {
  const pendingToolCall = parsePendingToolCall(part);

  if (pendingToolCall?.kind === 'toolCallApproval') {
    return {
      toolCallId: pendingToolCall.toolCallId,
      proposal: pendingToolCall.proposal,
    };
  }

  if (
    !isToolUIPart(part) ||
    getToolName(part) !== PROPOSE_TOOL_CALL_TOOL_NAME
  ) {
    return null;
  }

  const result = (
    part.output as { result?: ProposeToolCallToolResult } | undefined
  )?.result;

  return result?.status === 'queued'
    ? { toolCallId: part.toolCallId, proposal: result.proposal }
    : null;
};

export const getPendingAiChatToolCallApprovals = (
  messages: ExtendedUIMessage[],
): AiChatPendingToolCallApproval[] =>
  messages
    .flatMap((message) => message.parts.map(parsePendingToolCallApproval))
    .filter(isDefined);
