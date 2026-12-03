import { useAiChatDraftParticipants } from '@/ai-chat/composer/hooks/useAiChatDraftParticipants';
import { getAiChatComposerPlaceholder } from '@/ai-chat/composer/utils/getAiChatComposerPlaceholder';
import { useAiChatAssistantProfile } from '@/ai-chat/hooks/useAiChatAssistantProfile';
import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { aiChatThreadIsDirectMessageFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadIsDirectMessageFamilySelector';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';

export const useAiChatComposerPlaceholder = () => {
  const { threadId } = useAiChatInstanceOrThrow();
  const isDirectMessage = useAtomFamilySelectorValue(
    aiChatThreadIsDirectMessageFamilySelector,
    threadId,
  );
  const { displayName: assistantDisplayName } = useAiChatAssistantProfile();
  const { isAssistantParticipant, workspaceMembers } =
    useAiChatDraftParticipants();

  return getAiChatComposerPlaceholder({
    isDirectMessage,
    isAssistantParticipant,
    workspaceMembers,
    assistantDisplayName,
  });
};
