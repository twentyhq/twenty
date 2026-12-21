import { InboxThreadConversationType } from 'twenty-shared/ai';

import { useAiChatThreadClick } from '@/ai-chat/threads/hooks/useAiChatThreadClick';
import { useInboxThreadChange } from '@/inbox/hooks/useInboxThreadChange';

export const useInboxThreadClick = (
  options: Parameters<typeof useAiChatThreadClick>[0] = {},
) => {
  const { handleThreadClick: openChat } = useAiChatThreadClick(options);
  const { openThread } = useInboxThreadChange({
    onChatThreadChange: (id) => openChat({ id }),
  });

  const handleDirectMessageClick = (threadId: string) =>
    openThread({
      id: threadId,
      conversationType: InboxThreadConversationType.DIRECT_MESSAGE,
    });

  return { handleThreadClick: openThread, handleDirectMessageClick };
};
