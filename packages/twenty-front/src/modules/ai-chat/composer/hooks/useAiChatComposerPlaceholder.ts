import { useLingui } from '@lingui/react/macro';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { useAiChatDraftParticipants } from '@/ai-chat/composer/hooks/useAiChatDraftParticipants';
import { useFormatAiChatParticipantNames } from '@/ai-chat/composer/hooks/useFormatAiChatParticipantNames';
import { getAiChatParticipantFirstName } from '@/ai-chat/composer/utils/getAiChatParticipantFirstName';
import { useAiChatAssistantProfile } from '@/ai-chat/hooks/useAiChatAssistantProfile';
import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { aiChatThreadIsDirectMessageFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadIsDirectMessageFamilySelector';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';

export const useAiChatComposerPlaceholder = () => {
  const { t } = useLingui();
  const { threadId } = useAiChatInstanceOrThrow();
  const isDirectMessage = useAtomFamilySelectorValue(
    aiChatThreadIsDirectMessageFamilySelector,
    threadId,
  );
  const { displayName: assistantDisplayName } = useAiChatAssistantProfile();
  const { isAssistantParticipant, workspaceMembers } =
    useAiChatDraftParticipants();
  const formatAiChatParticipantNames = useFormatAiChatParticipantNames();

  if (isDirectMessage) {
    return t`Write a message...`;
  }

  if (!isNonEmptyArray(workspaceMembers)) {
    return isAssistantParticipant
      ? t`Ask, search or make anything...`
      : t`Write a message...`;
  }

  const participantNames = formatAiChatParticipantNames([
    ...workspaceMembers.map(getAiChatParticipantFirstName),
    ...(isAssistantParticipant ? [assistantDisplayName] : []),
  ]);

  return t`Message ${participantNames}`;
};
