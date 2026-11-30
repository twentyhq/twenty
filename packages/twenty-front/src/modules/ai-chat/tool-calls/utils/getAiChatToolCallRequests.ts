import { isString } from '@sniptt/guards';
import { getToolName, isToolUIPart } from 'ai';
import {
  type ExtendedUIMessagePart,
  PAUSING_TOOL_NAMES,
} from 'twenty-shared/ai';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { type AiChatToolCallRequest } from '@/ai-chat/tool-calls/types/AiChatToolCallRequest';
import { parsePendingToolCall } from '@/ai-chat/tool-calls/utils/parsePendingToolCall';

const toAiChatToolCallRequest = (
  part: ExtendedUIMessagePart,
): AiChatToolCallRequest | null => {
  const pendingToolCall = parsePendingToolCall(part);

  if (isDefined(pendingToolCall)) {
    return {
      status: 'pending',
      toolCallId: pendingToolCall.toolCallId,
      pendingToolCall,
    };
  }

  if (
    !isToolUIPart(part) ||
    !PAUSING_TOOL_NAMES.has(getToolName(part)) ||
    !isPlainObject(part.output) ||
    !isPlainObject(part.output.result) ||
    !isString(part.output.result.status) ||
    part.output.result.status === 'pending'
  ) {
    return null;
  }

  return { status: 'answered', toolCallId: part.toolCallId, toolPart: part };
};

// a step runs only once every request is answered, so its answered requests stay listed until then
export const getAiChatToolCallRequests = (
  parts: ExtendedUIMessagePart[],
): AiChatToolCallRequest[] => {
  const requests = parts.map(toAiChatToolCallRequest).filter(isDefined);

  return requests.some(({ status }) => status === 'pending') ? requests : [];
};
