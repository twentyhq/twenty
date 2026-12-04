import { type MessageDescriptor } from '@lingui/core';
import { msg, plural } from '@lingui/core/macro';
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
}: Omit<
  GetAiChatDraftIntroStatusArgs,
  'assistantDisplayName'
>): MessageDescriptor[] => {
  if (workspaceMembers.length === 0) {
    return [];
  }

  if (workspaceMembers.length > 1) {
    const peopleCount = workspaceMembers.length;

    const peopleStatus = msg`${plural(peopleCount, {
      one: '# person',
      other: '# people',
    })}`;

    if (!isDefined(onlineWorkspaceMemberIds)) {
      return [peopleStatus];
    }

    const onlineCount = workspaceMembers.filter(({ id }) =>
      onlineWorkspaceMemberIds.includes(id),
    ).length;

    return [
      peopleStatus,
      msg`${plural(onlineCount, { one: '# online', other: '# online' })}`,
    ];
  }

  if (!isDefined(onlineWorkspaceMemberIds)) {
    return [];
  }

  const [workspaceMember] = workspaceMembers;
  const isOnline = onlineWorkspaceMemberIds.includes(workspaceMember.id);

  if (!isAssistantParticipant) {
    return [isOnline ? msg`Online` : msg`Offline`];
  }

  const shortName = getAiChatParticipantShortName(workspaceMember);

  return [
    isOnline ? msg`${shortName} is online` : msg`${shortName} is offline`,
  ];
};

const getAssistantStatus = ({
  workspaceMembers,
  isAssistantParticipant,
  assistantDisplayName,
}: Omit<
  GetAiChatDraftIntroStatusArgs,
  'onlineWorkspaceMemberIds'
>): MessageDescriptor[] => {
  if (!isAssistantParticipant) {
    return [];
  }

  if (workspaceMembers.length === 0) {
    return [msg`Your AI assistant`];
  }

  return [msg`${assistantDisplayName} can join in`];
};

export const getAiChatDraftIntroStatus = ({
  workspaceMembers,
  onlineWorkspaceMemberIds,
  isAssistantParticipant,
  assistantDisplayName,
}: GetAiChatDraftIntroStatusArgs): MessageDescriptor[] => {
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
  ];
};
