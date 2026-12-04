import { type AgentChatThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-chat-thread.workspace-entity';

export type AgentChatReplyPolicyThread = Pick<
  AgentChatThreadWorkspaceEntity,
  | 'id'
  | 'pendingQuestionMessageId'
  | 'workspaceMemberId'
  | 'writerWorkspaceMemberIds'
  | 'directMessageFirstWorkspaceMemberId'
  | 'directMessageSecondWorkspaceMemberId'
>;
