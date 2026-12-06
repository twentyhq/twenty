import { isToolUIPart } from 'ai';
import {
  type ExtendedUIMessage,
  type ExtendedUIMessagePart,
  type ProposeToolCallToolResult,
  type ProposedToolCall,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { isQueuedToolCallPart } from '@/ai-chat/tool-calls/utils/isQueuedToolCallPart';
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

  if (!isToolUIPart(part) || !isQueuedToolCallPart(part)) {
    return null;
  }

  const { proposal } = (part.output as { result: ProposeToolCallToolResult })
    .result;

  return { toolCallId: part.toolCallId, proposal };
};

export const getPendingAiChatToolCallApprovals = (
  messages: ExtendedUIMessage[],
): AiChatPendingToolCallApproval[] =>
  messages
    .flatMap((message) => message.parts.map(parsePendingToolCallApproval))
    .filter(isDefined);
