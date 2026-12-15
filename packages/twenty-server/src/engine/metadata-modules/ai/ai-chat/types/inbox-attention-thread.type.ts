import {
  type AgentChatThreadConversationType,
  type InboxThreadFacts,
} from 'twenty-shared/ai';

export type InboxAttentionThread = {
  threadId: string;
  conversationType: AgentChatThreadConversationType;
  facts: InboxThreadFacts;
};
