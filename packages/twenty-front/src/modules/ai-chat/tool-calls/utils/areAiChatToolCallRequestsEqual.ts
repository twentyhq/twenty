import { type AiChatToolCallRequest } from '@/ai-chat/tool-calls/types/AiChatToolCallRequest';

const isSameToolCallRequest = (
  previousRequest: AiChatToolCallRequest,
  nextRequest: AiChatToolCallRequest,
): boolean => {
  if (
    previousRequest.toolCallId !== nextRequest.toolCallId ||
    previousRequest.status !== nextRequest.status
  ) {
    return false;
  }

  return previousRequest.status === 'answered' &&
    nextRequest.status === 'answered'
    ? previousRequest.toolPart === nextRequest.toolPart
    : true;
};

export const areAiChatToolCallRequestsEqual = (
  previousRequests: AiChatToolCallRequest[],
  nextRequests: AiChatToolCallRequest[],
): boolean =>
  previousRequests.length === nextRequests.length &&
  previousRequests.every((previousRequest, index) =>
    isSameToolCallRequest(previousRequest, nextRequests[index]),
  );
