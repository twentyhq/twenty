import { AgentChatThreadConversationType } from 'twenty-shared/ai';

import { type InboxThreadsPage } from '../../types/InboxThreadsPage';
import { queryChatThreads } from './queryChatThreads';

// The person's own assistant conversations, like the recent chats in Twenty
export const fetchRecentChats = ({
  after,
}: {
  after?: string | null;
} = {}): Promise<InboxThreadsPage> =>
  queryChatThreads({
    getFilter: (workspaceMemberId) => ({
      workspaceMemberId: { eq: workspaceMemberId },
      conversationType: { eq: AgentChatThreadConversationType.STANDARD },
    }),
    after,
  });
