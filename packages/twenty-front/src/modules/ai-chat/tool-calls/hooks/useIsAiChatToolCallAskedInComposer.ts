import { useAiChatToolCallRequests } from '@/ai-chat/tool-calls/hooks/useAiChatToolCallRequests';
import { useCurrentAiChatThreadAccess } from '@/ai-chat/threads/hooks/useCurrentAiChatThreadAccess';

export const useIsAiChatToolCallAskedInComposer = (toolCallId: string) => {
  const toolCallRequests = useAiChatToolCallRequests();
  const access = useCurrentAiChatThreadAccess();

  return (
    access === 'writer' &&
    toolCallRequests.some(
      (toolCallRequest) => toolCallRequest.toolCallId === toolCallId,
    )
  );
};
