import { useAiChatDraftParticipants } from '@/ai-chat/composer/hooks/useAiChatDraftParticipants';
import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { useIsOnNewAiChatSlot } from '@/ai-chat/hooks/useIsOnNewAiChatSlot';
import { aiChatThreadIsAssistantParticipantFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadIsAssistantParticipantFamilySelector';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';

export const useIsAiChatAssistantParticipant = () => {
  const { threadId } = useAiChatInstanceOrThrow();
  const isOnNewAiChatSlot = useIsOnNewAiChatSlot();
  const { isAssistantParticipant: isDraftAssistantParticipant } =
    useAiChatDraftParticipants();
  const isThreadAssistantParticipant = useAtomFamilySelectorValue(
    aiChatThreadIsAssistantParticipantFamilySelector,
    threadId,
  );

  return isOnNewAiChatSlot
    ? isDraftAssistantParticipant
    : isThreadAssistantParticipant;
};
