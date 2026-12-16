import { isDefined } from 'twenty-shared/utils';

import { type AiChatMessageToolCallRequest } from '@/ai-chat/tool-calls/types/AiChatMessageToolCallRequest';
import { type AiChatRequestCard } from '@/ai-chat/tool-calls/types/AiChatRequestCard';
import { isAiChatQuestionRequest } from '@/ai-chat/tool-calls/utils/isAiChatQuestionRequest';

export const getAiChatRequestCards = (
  requests: AiChatMessageToolCallRequest[],
): AiChatRequestCard[] =>
  requests.reduce<AiChatRequestCard[]>((cards, request) => {
    const previousCard = cards.at(-1);

    if (
      !isDefined(previousCard) ||
      previousCard.requests[0].messageId !== request.messageId ||
      !isAiChatQuestionRequest(previousCard.requests[0]) ||
      !isAiChatQuestionRequest(request)
    ) {
      return [
        ...cards,
        {
          toolCallId: request.toolCallId,
          status: request.status,
          requests: [request],
        },
      ];
    }

    return [
      ...cards.slice(0, -1),
      {
        ...previousCard,
        status: request.status === 'pending' ? 'pending' : previousCard.status,
        requests: [...previousCard.requests, request],
      },
    ];
  }, []);
