import { getToolName } from 'ai';
import { ASK_QUESTION_TOOL_NAME } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { type AiChatRequestCard } from '@/ai-chat/tool-calls/types/AiChatRequestCard';
import { type AiChatToolCallRequest } from '@/ai-chat/tool-calls/types/AiChatToolCallRequest';

const isQuestion = (request: AiChatToolCallRequest) =>
  request.status === 'pending'
    ? request.pendingToolCall.kind === 'question'
    : getToolName(request.toolPart) === ASK_QUESTION_TOOL_NAME;

export const getAiChatRequestCards = (
  requests: AiChatRequestCard['requests'],
): AiChatRequestCard[] => {
  const cards: AiChatRequestCard[] = [];

  for (const request of requests) {
    const previous = cards.at(-1);

    // Keep answered questions in the same widget so Previous can revisit them.
    if (
      isDefined(previous) &&
      previous.requests[0].messageId === request.messageId &&
      isQuestion(previous.requests[0]) &&
      isQuestion(request)
    ) {
      previous.requests.push(request);
      if (request.status === 'pending') {
        previous.status = 'pending';
      }
    } else {
      cards.push({
        toolCallId: request.toolCallId,
        status: request.status,
        requests: [request],
      });
    }
  }

  return cards;
};
