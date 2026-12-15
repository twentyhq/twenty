import { type BrowsingContextType } from 'src/engine/metadata-modules/ai/ai-agent/types/browsing-context.type';
import { type InboxMemberMessageActor } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-member-message-actor.type';
import { type InboxMemberMessage } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-member-message.type';
import { type InboxMessageAddressing } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-message-addressing.type';
import { type AgentInboxCallerAuthContext } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-inbox-caller-auth-context.type';

export type InboxMemberMessageSendArguments = {
  actor: InboxMemberMessageActor;
  callerAuthContext: AgentInboxCallerAuthContext;
  target: { threadId: string; channelId?: string | null };
  message: InboxMemberMessage;
  addressing: InboxMessageAddressing;
  assistant: {
    isMentioned: boolean;
    isInitiallyIncluded: boolean;
    isReplyRequested: boolean;
  };
  execution: { modelId?: string; browsingContext: BrowsingContextType | null };
};
