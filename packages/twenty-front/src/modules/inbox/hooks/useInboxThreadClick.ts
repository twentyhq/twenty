import { InboxThreadConversationType } from 'twenty-shared/ai';

import { useAiChatThreadClick } from '@/ai-chat/threads/hooks/useAiChatThreadClick';
import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { useOpenInboxThread } from '@/inbox/hooks/useOpenInboxThread';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const useInboxThreadClick = (
  options: Parameters<typeof useAiChatThreadClick>[0] = {},
) => {
  const { handleThreadClick: openChat } = useAiChatThreadClick(options);
  const isInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );
  const { openInboxThread } = useOpenInboxThread();

  const handleDirectMessageClick = (recordId: string) =>
    openInboxThread({
      id: recordId,
      conversationType: InboxThreadConversationType.DIRECT_MESSAGE,
    });

  const handleThreadClick = (
    thread: Pick<AiChatThreadRecord, 'id' | 'conversationType'>,
  ) => {
    if (
      isInboxEnabled &&
      thread.conversationType === InboxThreadConversationType.DIRECT_MESSAGE
    ) {
      handleDirectMessageClick(thread.id);
      return;
    }

    openChat(thread);
  };

  return { handleThreadClick, handleDirectMessageClick };
};
