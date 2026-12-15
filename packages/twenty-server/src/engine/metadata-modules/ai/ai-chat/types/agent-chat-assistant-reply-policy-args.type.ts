import { type AgentChatAssistantParticipation } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-assistant-participation.type';
import { type AgentChatMemberMessageActor } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-member-message-actor.type';
import { type AgentChatMessageAddressing } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-message-addressing.type';
import { type AgentChatThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-chat-thread.workspace-entity';

export type AgentChatAssistantReplyPolicyArgs = AgentChatMessageAddressing & {
  actor: AgentChatMemberMessageActor;
  thread: Pick<
    AgentChatThreadWorkspaceEntity,
    | 'id'
    | 'pendingQuestionMessageId'
    | 'conversationType'
    | 'workspaceMemberId'
    | 'writerWorkspaceMemberIds'
  >;
  participation: Pick<AgentChatAssistantParticipation, 'replyDecision'>;
  isInboxEnabled: boolean;
  isDirectMessage: boolean;
  isReplyToTeammate: boolean;
  text: string;
};
