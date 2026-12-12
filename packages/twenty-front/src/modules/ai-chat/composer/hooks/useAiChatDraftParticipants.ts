import { useHasAiChatNewThreadRecipientField } from '@/ai-chat/composer/hooks/useHasAiChatNewThreadRecipientField';
import { aiChatComposerNewThreadRecipientsFamilyState } from '@/ai-chat/composer/states/aiChatComposerNewThreadRecipientsFamilyState';
import { getAiChatDraftParticipants } from '@/ai-chat/composer/utils/getAiChatDraftParticipants';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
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

  return getAiChatDraftParticipants({
    hasRecipientField,
    newThreadRecipients: aiChatComposerNewThreadRecipients,
    currentWorkspaceMembers,
  });
};
