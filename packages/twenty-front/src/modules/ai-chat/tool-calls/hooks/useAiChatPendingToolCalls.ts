import { useMemo } from 'react';

import { useAiChatToolCallRequests } from '@/ai-chat/tool-calls/hooks/useAiChatToolCallRequests';
import { type AiChatPendingToolCall } from '@/ai-chat/tool-calls/types/AiChatPendingToolCall';

export const useAiChatPendingToolCalls = (): AiChatPendingToolCall[] => {
  const toolCallRequests = useAiChatToolCallRequests();

  return useMemo(
    () =>
      toolCallRequests.flatMap((toolCallRequest) =>
        toolCallRequest.status === 'pending'
          ? [toolCallRequest.pendingToolCall]
          : [],
      ),
    [toolCallRequests],
  );
};
