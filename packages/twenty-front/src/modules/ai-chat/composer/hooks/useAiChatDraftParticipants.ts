import { isDefined } from 'twenty-shared/utils';

import { AI_CHAT_NEW_THREAD_DEFAULT_RECIPIENTS } from '@/ai-chat/composer/constants/AiChatNewThreadDefaultRecipients';
import { aiChatComposerNewThreadRecipientsFamilyState } from '@/ai-chat/composer/states/aiChatComposerNewThreadRecipientsFamilyState';
import { useIsOnNewAiChatSlot } from '@/ai-chat/hooks/useIsOnNewAiChatSlot';
import { useIsWorkspaceSetupChat } from '@/ai-chat/hooks/useIsWorkspaceSetupChat';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const useAiChatDraftParticipants = () => {
  const isOnNewAiChatSlot = useIsOnNewAiChatSlot();
  const isWorkspaceSetupChat = useIsWorkspaceSetupChat();
  const isAiChatInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );
  const newAiChatThreadId = useAtomStateValue(newAiChatThreadIdState);
  const aiChatComposerNewThreadRecipients = useAtomFamilyStateValue(
    aiChatComposerNewThreadRecipientsFamilyState,
    newAiChatThreadId,
  );
  const currentWorkspaceMembers = useAtomStateValue(
    currentWorkspaceMembersState,
  );

  const hasRecipientField =
    isAiChatInboxEnabled && isOnNewAiChatSlot && !isWorkspaceSetupChat;
  const recipients = hasRecipientField
    ? aiChatComposerNewThreadRecipients
    : AI_CHAT_NEW_THREAD_DEFAULT_RECIPIENTS;

  return {
    isAssistantParticipant: recipients.isAssistantParticipant,
    hasChannel: isDefined(recipients.channelId),
    workspaceMembers: currentWorkspaceMembers.filter(({ id }) =>
      recipients.recipientWorkspaceMemberIds.includes(id),
    ),
  };
};
