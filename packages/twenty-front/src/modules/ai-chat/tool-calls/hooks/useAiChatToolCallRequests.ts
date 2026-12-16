import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { aiChatThreadToolCallRequestsFamilySelector } from '@/ai-chat/tool-calls/states/selectors/aiChatThreadToolCallRequestsFamilySelector';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';

export const useAiChatToolCallRequests = () => {
  const { threadId } = useAiChatInstanceOrThrow();

  return useAtomFamilySelectorValue(
    aiChatThreadToolCallRequestsFamilySelector,
    { threadId },
  );
};
