import {
  type AgentMessageRow,
  type ExtendedUIMessage,
  mapAgentMessagesToUIMessages,
} from 'twenty-shared/ai';

import { CHAT_MESSAGES_QUERY } from '../../constants/AGENT_CHAT_DOCUMENTS';
import { requestGraphql } from '../requestGraphql';
import { requireFreshSession } from '../requireFreshSession';

export const fetchChatMessages = async (
  threadId: string,
): Promise<ExtendedUIMessage[]> => {
  const { chatMessages } = await requestGraphql<{
    chatMessages: AgentMessageRow[];
  }>({
    session: await requireFreshSession(),
    endpoint: 'metadata',
    query: CHAT_MESSAGES_QUERY,
    variables: { threadId },
  });

  return mapAgentMessagesToUIMessages(chatMessages);
};
