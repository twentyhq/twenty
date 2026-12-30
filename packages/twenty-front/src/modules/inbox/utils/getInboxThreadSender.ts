import { getAiChatSenderLabel } from '@/ai-chat/utils/getAiChatSenderLabel';
import { type PartialWorkspaceMember } from '@/settings/roles/types/RoleWithPartialMembers';

export const getInboxThreadSender = ({
  workspaceMembers,
  senderWorkspaceMemberId,
}: {
  workspaceMembers: PartialWorkspaceMember[];
  senderWorkspaceMemberId: string;
}) => {
  const sender = workspaceMembers.find(
    ({ id }) => id === senderWorkspaceMemberId,
  );

  return {
    sender,
    senderName: getAiChatSenderLabel({
      sender,
      isCurrentWorkspaceMember: false,
    }),
  };
};
