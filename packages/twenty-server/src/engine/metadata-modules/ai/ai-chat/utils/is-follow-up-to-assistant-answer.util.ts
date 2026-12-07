import { AgentMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-message-role.enum';
import { type AgentMessageWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-message.workspace-entity';

export const isFollowUpToAssistantAnswer = ({
  recentMessagesNewestFirst,
  senderWorkspaceMemberId,
}: {
  recentMessagesNewestFirst: Pick<
    AgentMessageWorkspaceEntity,
    'role' | 'senderWorkspaceMemberId'
  >[];
  senderWorkspaceMemberId: string;
}): boolean => {
  if (recentMessagesNewestFirst[0]?.role !== AgentMessageRole.ASSISTANT) {
    return false;
  }

  const answeredMessage = recentMessagesNewestFirst.find(
    ({ role }) => role === AgentMessageRole.USER,
  );

  return answeredMessage?.senderWorkspaceMemberId === senderWorkspaceMemberId;
};
