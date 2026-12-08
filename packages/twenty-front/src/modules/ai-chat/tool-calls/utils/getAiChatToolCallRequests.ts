import { isString } from '@sniptt/guards';
import { isToolUIPart } from 'ai';
import {
  type ExtendedUIMessagePart,
  isPausingToolPart,
} from 'twenty-shared/ai';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { type AiChatToolCallRequest } from '@/ai-chat/tool-calls/types/AiChatToolCallRequest';
import { parsePendingToolCall } from '@/ai-chat/tool-calls/utils/parsePendingToolCall';

const parseAiChatToolCallRequest = (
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
    !isPausingToolPart(part) ||
    !isPlainObject(part.output) ||
    !isPlainObject(part.output.result) ||
    !isString(part.output.result.status) ||
    part.output.result.status === 'pending'
  ) {
    return null;
  }

  return { status: 'answered', toolCallId: part.toolCallId, toolPart: part };
};

export const getAiChatToolCallRequests = (
  parts: ExtendedUIMessagePart[],
): AiChatToolCallRequest[] => {
  const requests = parts.map(parseAiChatToolCallRequest).filter(isDefined);

  return requests.some(({ status }) => status === 'pending') ? requests : [];
};
