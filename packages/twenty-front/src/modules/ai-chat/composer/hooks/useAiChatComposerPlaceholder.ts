import { useLingui } from '@lingui/react/macro';

import { useAiChatDraftParticipants } from '@/ai-chat/composer/hooks/useAiChatDraftParticipants';
import { useIsAiChatAssistantParticipant } from '@/ai-chat/composer/hooks/useIsAiChatAssistantParticipant';
import { getAiChatComposerPlaceholder } from '@/ai-chat/composer/utils/getAiChatComposerPlaceholder';
import { useAiChatAssistantProfile } from '@/ai-chat/hooks/useAiChatAssistantProfile';
import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { aiChatThreadIsDirectMessageFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadIsDirectMessageFamilySelector';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';

export const useAiChatComposerPlaceholder = ({
  hasApprovalComposer,
}: {
  hasApprovalComposer: boolean;
}) => {
  const { i18n } = useLingui();
  const { threadId } = useAiChatInstanceOrThrow();
  const isDirectMessage = useAtomFamilySelectorValue(
    aiChatThreadIsDirectMessageFamilySelector,
    threadId,
  );
  const { displayName: assistantDisplayName } = useAiChatAssistantProfile();
  const isAssistantParticipant = useIsAiChatAssistantParticipant();
  const { channel, workspaceMembers } = useAiChatDraftParticipants();

  return i18n._(
    getAiChatComposerPlaceholder({
      hasApprovalComposer,
      isDirectMessage,
      isAssistantParticipant,
      workspaceMembers,
      assistantDisplayName,
      channelName: channel?.name,
    }),
  );
};
