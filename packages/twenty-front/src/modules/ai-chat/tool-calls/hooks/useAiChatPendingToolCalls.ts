import { useAiChatToolCallRequests } from '@/ai-chat/tool-calls/hooks/useAiChatToolCallRequests';
import { type AiChatPendingToolCall } from '@/ai-chat/tool-calls/types/AiChatPendingToolCall';

export const useAiChatPendingToolCalls = (): AiChatPendingToolCall[] => {
  const toolCallRequests = useAiChatToolCallRequests();

  return toolCallRequests.flatMap((toolCallRequest) =>
    toolCallRequest.status === 'pending'
      ? [toolCallRequest.pendingToolCall]
      : [],
  );
};
