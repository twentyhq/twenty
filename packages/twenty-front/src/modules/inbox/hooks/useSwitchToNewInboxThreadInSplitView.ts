import { useSwitchToNewAiChat } from '@/ai-chat/composer/hooks/useSwitchToNewAiChat';
import { useOpenInboxThreadInSplitView } from '@/inbox/hooks/useOpenInboxThreadInSplitView';

export const useSwitchToNewInboxThreadInSplitView = () => {
  const { openNewInboxThreadInSplitView } = useOpenInboxThreadInSplitView();
  const { switchToNewAiChat } = useSwitchToNewAiChat({
    openNewAiChatInSplitView: openNewInboxThreadInSplitView,
  });

  return { switchToNewInboxThreadInSplitView: switchToNewAiChat };
};
