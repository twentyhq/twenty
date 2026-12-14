import { getToolName } from 'ai';
import { ASK_QUESTION_TOOL_NAME } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { type AiChatToolCallRequest } from '@/ai-chat/tool-calls/types/AiChatToolCallRequest';

type MessageRequest = AiChatToolCallRequest & { messageId: string };

type RequestCard = {
  toolCallId: string;
  status: AiChatToolCallRequest['status'];
  requests: MessageRequest[];
};

const isQuestion = (request: AiChatToolCallRequest) =>
  request.status === 'pending'
    ? request.pendingToolCall.kind === 'question'
    : getToolName(request.toolPart) === ASK_QUESTION_TOOL_NAME;

export const getAiChatRequestCards = (requests: MessageRequest[]) => {
  const cards: RequestCard[] = [];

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
