import { useHasAiChatNewThreadRecipientField } from '@/ai-chat/composer/hooks/useHasAiChatNewThreadRecipientField';
import { aiChatComposerNewThreadRecipientsFamilyState } from '@/ai-chat/composer/states/aiChatComposerNewThreadRecipientsFamilyState';
import { getAiChatDraftParticipants } from '@/ai-chat/composer/utils/getAiChatDraftParticipants';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { aiChatChannelFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatChannelFamilySelector';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useAiChatDraftParticipants = () => {
  const hasRecipientField = useHasAiChatNewThreadRecipientField();
  const newAiChatThreadId = useAtomStateValue(newAiChatThreadIdState);
  const aiChatComposerNewThreadRecipients = useAtomFamilyStateValue(
    aiChatComposerNewThreadRecipientsFamilyState,
    newAiChatThreadId,
  );
  const currentWorkspaceMembers = useAtomStateValue(
    currentWorkspaceMembersState,
  );

  const { channelId, isAssistantParticipant, workspaceMembers } =
    getAiChatDraftParticipants({
      hasRecipientField,
      newThreadRecipients: aiChatComposerNewThreadRecipients,
      currentWorkspaceMembers,
    });
  const aiChatChannel = useAtomFamilySelectorValue(
    aiChatChannelFamilySelector,
    channelId,
  );

  return { channel: aiChatChannel, isAssistantParticipant, workspaceMembers };
};
