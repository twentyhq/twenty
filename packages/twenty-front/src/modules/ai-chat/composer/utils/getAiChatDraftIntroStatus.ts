import { t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { getAiChatParticipantShortName } from '@/ai-chat/composer/utils/getAiChatParticipantShortName';
import { type PartialWorkspaceMember } from '@/settings/roles/types/RoleWithPartialMembers';

type GetAiChatDraftIntroStatusArgs = {
  workspaceMembers: PartialWorkspaceMember[];
  onlineWorkspaceMemberIds: string[] | null;
  isAssistantParticipant: boolean;
  assistantDisplayName: string;
};

const getWorkspaceMembersStatus = ({
  workspaceMembers,
  onlineWorkspaceMemberIds,
  isAssistantParticipant,
}: Omit<GetAiChatDraftIntroStatusArgs, 'assistantDisplayName'>) => {
  if (workspaceMembers.length === 0) {
    return [];
  }

  if (workspaceMembers.length > 1) {
    const peopleCount = workspaceMembers.length;

    if (!isDefined(onlineWorkspaceMemberIds)) {
      return [t`${peopleCount} people`];
    }

    const onlineCount = workspaceMembers.filter(({ id }) =>
      onlineWorkspaceMemberIds.includes(id),
    ).length;

    return [t`${peopleCount} people`, t`${onlineCount} online`];
  }

  if (!isDefined(onlineWorkspaceMemberIds)) {
    return [];
  }

  const [workspaceMember] = workspaceMembers;
  const isOnline = onlineWorkspaceMemberIds.includes(workspaceMember.id);

  if (!isAssistantParticipant) {
    return [isOnline ? t`Online` : t`Offline`];
  }

  const shortName = getAiChatParticipantShortName(workspaceMember);

  return [isOnline ? t`${shortName} is online` : t`${shortName} is offline`];
};

const getAssistantStatus = ({
  workspaceMembers,
  isAssistantParticipant,
  assistantDisplayName,
}: Omit<GetAiChatDraftIntroStatusArgs, 'onlineWorkspaceMemberIds'>) => {
  if (!isAssistantParticipant) {
    return [];
  }

  if (workspaceMembers.length === 0) {
    return [t`Your AI assistant`];
  }

  return [t`${assistantDisplayName} can join in`];
};

export const getAiChatDraftIntroStatus = ({
  workspaceMembers,
  onlineWorkspaceMemberIds,
  isAssistantParticipant,
  assistantDisplayName,
}: GetAiChatDraftIntroStatusArgs) => {
  const assistantStatus = getAssistantStatus({
    workspaceMembers,
    isAssistantParticipant,
    assistantDisplayName,
  });

  return [
    ...getWorkspaceMembersStatus({
      workspaceMembers,
      onlineWorkspaceMemberIds,
      isAssistantParticipant,
    }),
    ...assistantStatus,
  ].join(' · ');
};
