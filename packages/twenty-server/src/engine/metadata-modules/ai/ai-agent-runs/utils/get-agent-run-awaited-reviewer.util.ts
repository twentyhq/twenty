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

  if (isDefined(thread.channelId) && !isDefined(thread.assigneeId)) {
    return {
      waitingForWorkspaceMemberId: null,
      waitingForInboxChannelId: thread.channelId,
    };
  }

  return {
    waitingForWorkspaceMemberId: thread.assigneeId ?? thread.workspaceMemberId,
    waitingForInboxChannelId: null,
  };
};
