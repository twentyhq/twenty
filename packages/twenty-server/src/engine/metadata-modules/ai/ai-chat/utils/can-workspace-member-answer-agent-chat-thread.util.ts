import { isDefined } from 'twenty-shared/utils';

import { type AgentChatThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-chat-thread.workspace-entity';

// Mirrors AGENT_CHAT_CAN_ANSWER_PREDICATE
export const canWorkspaceMemberAnswerAgentChatThread = ({
  thread,
  workspaceMemberId,
}: {
  thread: Pick<
    AgentChatThreadWorkspaceEntity,
    | 'workspaceMemberId'
    | 'writerWorkspaceMemberIds'
    | 'assigneeId'
    | 'channelId'
  >;
  workspaceMemberId: string;
}): boolean =>
  isDefined(thread.channelId) ||
  thread.workspaceMemberId === workspaceMemberId ||
  thread.assigneeId === workspaceMemberId ||
  (thread.writerWorkspaceMemberIds ?? []).includes(workspaceMemberId);
