import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';

import { useAiChatDraftParticipants } from '@/ai-chat/composer/hooks/useAiChatDraftParticipants';
import { getAiChatParticipantFirstName } from '@/ai-chat/composer/utils/getAiChatParticipantFirstName';
import { useAiChatAssistantProfile } from '@/ai-chat/hooks/useAiChatAssistantProfile';
import { onlineWorkspaceMemberIdsState } from '@/tab-presence/states/onlineWorkspaceMemberIdsState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useAiChatDraftIntroStatus = () => {
  const { t } = useLingui();
  const { displayName: assistantDisplayName } = useAiChatAssistantProfile();
  const { isAssistantParticipant, workspaceMembers } =
    useAiChatDraftParticipants();
  const onlineWorkspaceMemberIds = useAtomStateValue(
    onlineWorkspaceMemberIdsState,
  );

  const getWorkspaceMembersStatus = () => {
    if (workspaceMembers.length === 0) {
      return [];
    }

    if (workspaceMembers.length > 1) {
      const peopleCount = workspaceMembers.length;
      const onlineCount = workspaceMembers.filter(({ id }) =>
        onlineWorkspaceMemberIds?.includes(id),
      ).length;

      return isDefined(onlineWorkspaceMemberIds)
        ? [t`${peopleCount} people`, t`${onlineCount} online`]
        : [t`${peopleCount} people`];
    }

    if (!isDefined(onlineWorkspaceMemberIds)) {
      return [];
    }

    const [workspaceMember] = workspaceMembers;
    const isOnline = onlineWorkspaceMemberIds.includes(workspaceMember.id);

    if (!isAssistantParticipant) {
      return [isOnline ? t`Online` : t`Offline`];
    }

    const firstName = getAiChatParticipantFirstName(workspaceMember);

    return [isOnline ? t`${firstName} is online` : t`${firstName} is offline`];
  };

  const getAssistantStatus = () => {
    if (!isAssistantParticipant) {
      return [];
    }

    return workspaceMembers.length === 0
      ? [t`Your AI assistant`]
      : [t`${assistantDisplayName} can join in`];
  };

  return [...getWorkspaceMembersStatus(), ...getAssistantStatus()].join(' · ');
};
