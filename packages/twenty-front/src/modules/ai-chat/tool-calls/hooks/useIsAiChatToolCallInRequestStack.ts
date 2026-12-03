import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { aiChatThreadRequestStackToolCallIdsFamilySelector } from '@/ai-chat/tool-calls/states/selectors/aiChatThreadRequestStackToolCallIdsFamilySelector';
import { useCurrentAiChatThreadAccess } from '@/ai-chat/threads/hooks/useCurrentAiChatThreadAccess';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';

export const useIsAiChatToolCallInRequestStack = (toolCallId: string) => {
  const { threadId } = useAiChatInstanceOrThrow();
  const requestStackToolCallIds = useAtomFamilySelectorValue(
    aiChatThreadRequestStackToolCallIdsFamilySelector,
    { threadId },
  );
  const access = useCurrentAiChatThreadAccess();

  return access === 'writer' && requestStackToolCallIds.includes(toolCallId);
};
