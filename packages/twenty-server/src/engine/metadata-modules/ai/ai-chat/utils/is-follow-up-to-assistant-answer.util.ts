import { isDefined } from 'twenty-shared/utils';

import { AgentMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-message-role.enum';
import { type AgentMessageWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-message.workspace-entity';

// an inbox app also writes with the assistant role, and a message sent while Ada
// was answering someone else sits in its own turn: only Ada's row in the sender's turn counts
export const isFollowUpToAssistantAnswer = ({
  recentMessagesNewestFirst,
  senderWorkspaceMemberId,
}: {
  recentMessagesNewestFirst: Pick<
    AgentMessageWorkspaceEntity,
    'role' | 'turnId' | 'senderWorkspaceMemberId' | 'senderApplicationId'
  >[];
  senderWorkspaceMemberId: string;
}): boolean => {
  const [newestMessage] = recentMessagesNewestFirst;

  if (
    newestMessage?.role !== AgentMessageRole.ASSISTANT ||
    isDefined(newestMessage.senderApplicationId) ||
    !isDefined(newestMessage.turnId)
  ) {
    return false;
  }

  const answeredMessage = recentMessagesNewestFirst.find(
    ({ role, turnId }) =>
      role === AgentMessageRole.USER && turnId === newestMessage.turnId,
  );

  return answeredMessage?.senderWorkspaceMemberId === senderWorkspaceMemberId;
};
