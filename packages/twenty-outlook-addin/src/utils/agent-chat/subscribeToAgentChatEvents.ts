import { createClient } from 'graphql-sse';
import { type AgentChatSubscriptionEvent } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { AGENT_CHAT_EVENT_SUBSCRIPTION } from '../../constants/AGENT_CHAT_DOCUMENTS';
import { type GraphqlError } from '../../types/GraphqlError';
import { getGraphqlErrorMessage } from '../getGraphqlErrorMessage';
import { requireFreshSession } from '../requireFreshSession';

type AgentChatEventPayload = {
  onAgentChatEvent?: { event: AgentChatSubscriptionEvent } | null;
};

export const subscribeToAgentChatEvents = ({
  issuer,
  threadId,
  onEvent,
  onError,
}: {
  issuer: string;
  threadId: string;
  onEvent: (event: AgentChatSubscriptionEvent) => void;
  onError: (message: string) => void;
}): (() => void) => {
  const client = createClient({
    url: `${issuer}/metadata`,
    // Called on every (re)connection, so a refreshed token is picked up
    headers: async () => {
      const session = await requireFreshSession();

      return { Authorization: `Bearer ${session.accessToken}` };
    },
    retryAttempts: 5,
  });

  const unsubscribe = client.subscribe<AgentChatEventPayload>(
    { query: AGENT_CHAT_EVENT_SUBSCRIPTION, variables: { threadId } },
    {
      next: ({ data, errors }) => {
        if (isDefined(errors) && errors.length > 0) {
          onError(getGraphqlErrorMessage(errors[0] as GraphqlError));

          return;
        }

        const event = data?.onAgentChatEvent?.event;

        if (isDefined(event)) {
          onEvent(event);
        }
      },
      error: (error) => {
        onError(error instanceof Error ? error.message : String(error));
      },
      complete: () => {},
    },
  );

  return () => {
    unsubscribe();
    client.dispose();
  };
};
