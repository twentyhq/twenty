import { isDefined, isNonEmptyString } from 'twenty-shared/utils';

import { getAiChatSenderLabel } from '@/ai-chat/utils/getAiChatSenderLabel';
import { type PartialWorkspaceMember } from '@/settings/roles/types/RoleWithPartialMembers';

export const getInboxThreadLastMessageSenderLabel = ({
  senderWorkspaceMemberId,
  workspaceMembers,
  currentWorkspaceMemberId,
  assistantDisplayName,
}: {
  senderWorkspaceMemberId: string | null | undefined;
  workspaceMembers: Pick<PartialWorkspaceMember, 'id' | 'name' | 'userEmail'>[];
  currentWorkspaceMemberId: string | undefined;
  assistantDisplayName: string;
}) => {
  if (!isDefined(senderWorkspaceMemberId)) {
    return assistantDisplayName;
  }

  const sender = workspaceMembers.find(
    ({ id }) => id === senderWorkspaceMemberId,
  );
  const isCurrentWorkspaceMember =
    senderWorkspaceMemberId === currentWorkspaceMemberId;
  const senderFirstName = sender?.name.firstName.trim();

  if (!isCurrentWorkspaceMember && isNonEmptyString(senderFirstName)) {
    return senderFirstName;
  }

  return getAiChatSenderLabel({ sender, isCurrentWorkspaceMember });
};
