import {
  type InboxThreadConversationType,
  type InboxThreadFacts,
} from 'twenty-shared/ai';

export type InboxAttentionThread = {
  threadId: string;
  conversationType: InboxThreadConversationType;
  facts: InboxThreadFacts;
};
