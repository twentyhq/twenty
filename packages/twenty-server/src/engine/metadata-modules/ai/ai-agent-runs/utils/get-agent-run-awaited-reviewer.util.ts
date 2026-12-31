import { getInboxThreadQuestionOwnerId } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { type AgentRunDTO } from 'src/engine/metadata-modules/ai/ai-agent-runs/dtos/agent-run.dto';
import { AgentTurnStatus } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-turn-status.enum';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';

export type AgentRunAwaitedThread = Pick<
  InboxThreadWorkspaceEntity,
  'pendingQuestionMessageId' | 'assigneeId' | 'channelId' | 'workspaceMemberId'
>;

export const getAgentRunAwaitedReviewer = ({
  status,
  thread,
}: {
  status: AgentTurnStatus;
  thread?: AgentRunAwaitedThread | null;
}): Pick<
  AgentRunDTO,
  'waitingForWorkspaceMemberId' | 'waitingForInboxChannelId'
> => {
  // a run also waits for events and delays, which leave no pending question
  if (
    status !== AgentTurnStatus.WAITING_FOR_INPUT ||
    !isDefined(thread?.pendingQuestionMessageId)
  ) {
    return {
      waitingForWorkspaceMemberId: null,
      waitingForInboxChannelId: null,
    };
  }

  const questionOwnerId = getInboxThreadQuestionOwnerId({
    assigneeId: thread.assigneeId,
    ownerWorkspaceMemberId: thread.workspaceMemberId,
  });

  return {
    waitingForWorkspaceMemberId: questionOwnerId,
    waitingForInboxChannelId: isDefined(questionOwnerId)
      ? null
      : thread.channelId,
  };
};
