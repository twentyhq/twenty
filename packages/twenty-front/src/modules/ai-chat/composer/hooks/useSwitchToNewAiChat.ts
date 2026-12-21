import { useStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';

import { useOpenAiChatThread } from '@/ai-chat/hooks/useOpenAiChatThread';
import { getSwitchedAiChatNewThreadRecipients } from '@/ai-chat/composer/utils/getSwitchedAiChatNewThreadRecipients';
import { hasAiChatNewThreadRecipients } from '@/ai-chat/composer/utils/hasAiChatNewThreadRecipients';
import { aiChatComposerNewThreadRecipientsFamilyState } from '@/ai-chat/composer/states/aiChatComposerNewThreadRecipientsFamilyState';
import { aiChatNewThreadRecipientFieldShouldFocusFamilyState } from '@/ai-chat/composer/states/aiChatNewThreadRecipientFieldShouldFocusFamilyState';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { aiChatComposerShouldFocusFamilyState } from '@/ai-chat/states/composer/aiChatComposerShouldFocusFamilyState';
import { isAiModePath } from '~/utils/isAiModePath';

type UseSwitchToNewAiChatParams = {
  shouldOpenInFullPage?: boolean;
};

export const useSwitchToNewAiChat = ({
  shouldOpenInFullPage: shouldOpenChatInFullPage = false,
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
    const shouldOpenInFullPage =
      shouldOpenChatInFullPage || isDefined(directMessageWorkspaceMemberIds);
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

    const shouldFocusFamilyState = hasAiChatNewThreadRecipients(
      newThreadRecipients,
    )
      ? aiChatComposerShouldFocusFamilyState
      : aiChatNewThreadRecipientFieldShouldFocusFamilyState;

    store.set(
      shouldFocusFamilyState.atomFamily({ threadId: newAiChatThreadId }),
      true,
    );

    return newAiChatThreadId;
  };

  return { switchToNewAiChat };
};
