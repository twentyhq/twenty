import { InboxThreadConversationType } from 'twenty-shared/ai';

import { useAiChatThreadClick } from '@/ai-chat/threads/hooks/useAiChatThreadClick';
import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { useNavigateToDefaultInboxView } from '@/inbox/hooks/useNavigateToDefaultInboxView';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const useInboxThreadClick = (
  options: Parameters<typeof useAiChatThreadClick>[0] = {},
) => {
  const { handleThreadClick: openChat } = useAiChatThreadClick(options);
  const { navigateToDefaultInboxView } = useNavigateToDefaultInboxView();
  const isInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );

  const handleDirectMessageClick = (threadId: string) =>
    void navigateToDefaultInboxView({ threadId });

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
