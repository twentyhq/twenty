import { InboxThreadConversationType } from 'twenty-shared/ai';

import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';

export const filterInboxRecentThreads = ({
  threads,
  shouldExcludeDirectMessages,
}: {
  threads: AiChatThreadRecord[];
  shouldExcludeDirectMessages: boolean;
}): AiChatThreadRecord[] =>
  shouldExcludeDirectMessages
    ? threads.filter(
        ({ conversationType }) =>
          conversationType !== InboxThreadConversationType.DIRECT_MESSAGE,
      )
    : threads;
