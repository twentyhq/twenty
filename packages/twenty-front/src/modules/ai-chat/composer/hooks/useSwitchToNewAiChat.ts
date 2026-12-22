import { useStore } from 'jotai';

import { useOpenAiChatThread } from '@/ai-chat/hooks/useOpenAiChatThread';
import { prepareNewAiChat } from '@/ai-chat/composer/utils/prepareNewAiChat';
import { isAiModePath } from '~/utils/isAiModePath';

type UseSwitchToNewAiChatParams = {
  shouldOpenInFullPage?: boolean;
};

export const useSwitchToNewAiChat = ({
  shouldOpenInFullPage = false,
}: UseSwitchToNewAiChatParams = {}) => {
  const store = useStore();
  const { openAiChatThread } = useOpenAiChatThread();

  const switchToNewAiChat = ({
    inboxChannelId = null,
  }: {
    inboxChannelId?: string | null;
  } = {}) => {
    const isShownInPage =
      shouldOpenInFullPage || isAiModePath(window.location.pathname);
    const threadId = prepareNewAiChat({
      store,
      channelId: isShownInPage ? inboxChannelId : null,
    });

    openAiChatThread({ threadId, shouldOpenInFullPage });

    return threadId;
  };

  return { switchToNewAiChat };
};
