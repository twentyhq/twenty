import { type InboxSubscriptionEvent } from 'twenty-shared/ai';

import { type AgentConversationInput } from '@/sdk/logic-function/agents/types/agent-conversation.type';
import { streamInboxEvents } from '@/sdk/logic-function/utils/stream-inbox-events.util';

const ON_INBOX_EVENT_SUBSCRIPTION = `
  subscription OnAgentChatEvent($agentUniversalIdentifier: UUID!, $threadKey: String!) {
    onAgentChatEvent(agentUniversalIdentifier: $agentUniversalIdentifier, threadKey: $threadKey) {
      event
    }
  }
`;

export type StreamConversationInput = AgentConversationInput & {
  signal?: AbortSignal;
};

export const streamConversation = ({
  signal,
  ...conversation
}: StreamConversationInput): AsyncGenerator<InboxSubscriptionEvent> =>
  streamInboxEvents({
    query: ON_INBOX_EVENT_SUBSCRIPTION,
    variables: conversation,
    caller: 'streamConversation',
    signal,
    closedEarlyAdvice: '; read the history and stream again to resume',
  });
