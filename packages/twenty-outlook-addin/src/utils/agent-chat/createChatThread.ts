import { CREATE_CHAT_THREAD_MUTATION } from '../../constants/AGENT_CHAT_DOCUMENTS';
import { requestGraphql } from '../requestGraphql';
import { requireFreshSession } from '../requireFreshSession';

export const createChatThread = async (): Promise<string> => {
  const { createChatThread: thread } = await requestGraphql<{
    createChatThread: { id: string };
  }>({
    session: await requireFreshSession(),
    endpoint: 'metadata',
    query: CREATE_CHAT_THREAD_MUTATION,
  });

  return thread.id;
};
