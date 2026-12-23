import { useStore } from 'jotai';

import { useOpenAiChatThread } from '@/ai-chat/hooks/useOpenAiChatThread';
import { updateAiChatNewThreadRecipientsAndRequestFocus } from '@/ai-chat/composer/utils/updateAiChatNewThreadRecipientsAndRequestFocus';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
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
    const newAiChatThreadId = store.get(newAiChatThreadIdState.atom);
    const isShownInPage =
      shouldOpenInFullPage || isAiModePath(window.location.pathname);

    updateAiChatNewThreadRecipientsAndRequestFocus({
      store,
      channelId: isShownInPage ? inboxChannelId : null,
    });

    openAiChatThread({ threadId: newAiChatThreadId, shouldOpenInFullPage });

    return newAiChatThreadId;
  };

  return { switchToNewAiChat };
};
