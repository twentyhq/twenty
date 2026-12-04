import { useStore } from 'jotai';

import { useOpenAiChatThread } from '@/ai-chat/hooks/useOpenAiChatThread';
import { AI_CHAT_FOCUS_NEW_THREAD_RECIPIENT_FIELD_EVENT_NAME } from '@/ai-chat/composer/constants/AiChatFocusNewThreadRecipientFieldEventName';
import { getSwitchedAiChatNewThreadRecipients } from '@/ai-chat/composer/utils/getSwitchedAiChatNewThreadRecipients';
import { hasAiChatNewThreadRecipients } from '@/ai-chat/composer/utils/hasAiChatNewThreadRecipients';
import { aiChatComposerNewThreadRecipientsFamilyState } from '@/ai-chat/composer/states/aiChatComposerNewThreadRecipientsFamilyState';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { aiChatComposerShouldFocusFamilyState } from '@/ai-chat/states/composer/aiChatComposerShouldFocusFamilyState';
import { dispatchBrowserEvent } from '@/browser-event/utils/dispatchBrowserEvent';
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
    directMessageWorkspaceMemberIds,
  }: {
    inboxChannelId?: string | null;
    directMessageWorkspaceMemberIds?: string[];
  } = {}) => {
    const newAiChatThreadId = store.get(newAiChatThreadIdState.atom);
    const isShownInPage =
      shouldOpenInFullPage || isAiModePath(window.location.pathname);
    const newThreadRecipients = getSwitchedAiChatNewThreadRecipients({
      recipients: store.get(
        aiChatComposerNewThreadRecipientsFamilyState.atomFamily(
          newAiChatThreadId,
        ),
      ),
      channelId: isShownInPage ? inboxChannelId : null,
      directMessageWorkspaceMemberIds,
    });

    store.set(
      aiChatComposerNewThreadRecipientsFamilyState.atomFamily(
        newAiChatThreadId,
      ),
      newThreadRecipients,
    );

    openAiChatThread({ threadId: newAiChatThreadId, shouldOpenInFullPage });

    if (!hasAiChatNewThreadRecipients(newThreadRecipients)) {
      // Reaches a recipient field that is already mounted; one that mounts
      // later focuses itself because it has no recipient.
      dispatchBrowserEvent(AI_CHAT_FOCUS_NEW_THREAD_RECIPIENT_FIELD_EVENT_NAME);

      return newAiChatThreadId;
    }

    store.set(
      aiChatComposerShouldFocusFamilyState.atomFamily({
        threadId: newAiChatThreadId,
      }),
      true,
    );

    return newAiChatThreadId;
  };

  return { switchToNewAiChat };
};
