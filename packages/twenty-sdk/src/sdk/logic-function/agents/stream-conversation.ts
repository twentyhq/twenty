import { type AgentStreamEvent } from 'twenty-shared/ai';

import { type AgentConversationInput } from '@/sdk/logic-function/agents/types/agent-conversation.type';
import { streamAgentEvents } from '@/sdk/logic-function/utils/stream-agent-events.util';

const ON_AGENT_CONVERSATION_EVENT_SUBSCRIPTION = `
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
}: StreamConversationInput): AsyncGenerator<AgentStreamEvent> =>
  streamAgentEvents({
    query: ON_AGENT_CONVERSATION_EVENT_SUBSCRIPTION,
    variables: conversation,
    caller: 'streamConversation',
    signal,
    closedEarlyAdvice: '; read the history and stream again to resume',
  });
