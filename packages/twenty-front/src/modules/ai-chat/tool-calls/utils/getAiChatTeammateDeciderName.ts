import { isDefined } from 'twenty-shared/utils';

import { getAiChatSenderLabel } from '@/ai-chat/utils/getAiChatSenderLabel';
import { type PartialWorkspaceMember } from '@/settings/roles/types/RoleWithPartialMembers';

export const getAiChatTeammateDeciderName = ({
  decidedByWorkspaceMemberId,
  currentWorkspaceMemberId,
  workspaceMembers,
}: {
  decidedByWorkspaceMemberId: string | undefined;
  currentWorkspaceMemberId: string | undefined;
  workspaceMembers: Pick<PartialWorkspaceMember, 'id' | 'name' | 'userEmail'>[];
}): string | undefined => {
  if (
    !isDefined(decidedByWorkspaceMemberId) ||
    decidedByWorkspaceMemberId === currentWorkspaceMemberId
  ) {
    return undefined;
  }

  return getAiChatSenderLabel({
    sender: workspaceMembers.find(
      (member) => member.id === decidedByWorkspaceMemberId,
    ),
    isCurrentWorkspaceMember: false,
  });
};
