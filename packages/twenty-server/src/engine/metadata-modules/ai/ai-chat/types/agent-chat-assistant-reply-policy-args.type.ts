import { type AgentChatAssistantParticipation } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-assistant-participation.type';
import { type AgentChatMemberMessageActor } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-member-message-actor.type';
import { type AgentChatReplyPolicyThread } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-reply-policy-thread.type';

export type AgentChatAssistantReplyPolicyArgs = {
  actor: AgentChatMemberMessageActor;
  thread: AgentChatReplyPolicyThread;
  participation: Pick<AgentChatAssistantParticipation, 'replyDecision'>;
  isInboxEnabled: boolean;
  isDirectMessage: boolean;
  text: string;
};
