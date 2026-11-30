import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { aiChatThreadIsToolCallInRequestStackFamilySelector } from '@/ai-chat/tool-calls/states/selectors/aiChatThreadIsToolCallInRequestStackFamilySelector';
import { useCurrentAiChatThreadAccess } from '@/ai-chat/threads/hooks/useCurrentAiChatThreadAccess';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';

export const useIsAiChatToolCallAskedInComposer = (toolCallId: string) => {
  const { threadId } = useAiChatInstanceOrThrow();
  const isInRequestStack = useAtomFamilySelectorValue(
    aiChatThreadIsToolCallInRequestStackFamilySelector,
    { threadId, toolCallId },
  );
  const access = useCurrentAiChatThreadAccess();

  return access === 'writer' && isInRequestStack;
};
