import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { aiChatThreadToolCallRequestsFamilySelector } from '@/ai-chat/tool-calls/states/selectors/aiChatThreadToolCallRequestsFamilySelector';
import { type AiChatToolCallRequest } from '@/ai-chat/tool-calls/types/AiChatToolCallRequest';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';

export const useAiChatToolCallRequests = (): AiChatToolCallRequest[] => {
  const { threadId } = useAiChatInstanceOrThrow();

  return useAtomFamilySelectorValue(
    aiChatThreadToolCallRequestsFamilySelector,
    { threadId },
  );
};
