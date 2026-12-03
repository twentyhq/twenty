import { useStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';

import { useOpenAiChatThread } from '@/ai-chat/hooks/useOpenAiChatThread';
import { aiChatComposerNewThreadRecipientsFamilyState } from '@/ai-chat/composer/states/aiChatComposerNewThreadRecipientsFamilyState';
import { aiChatNewThreadRecipientFieldShouldFocusFamilyState } from '@/ai-chat/composer/states/aiChatNewThreadRecipientFieldShouldFocusFamilyState';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { aiChatComposerShouldFocusFamilyState } from '@/ai-chat/states/composer/aiChatComposerShouldFocusFamilyState';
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

    store.set(
      aiChatComposerNewThreadRecipientsFamilyState.atomFamily(
        newAiChatThreadId,
      ),
      (recipients) => {
        if (isDefined(directMessageWorkspaceMemberIds)) {
          return {
            channelId: null,
            isAssistantParticipant: false,
            recipientWorkspaceMemberIds: directMessageWorkspaceMemberIds,
          };
        }

        return {
          ...recipients,
          channelId: isShownInPage ? inboxChannelId : null,
        };
      },
    );

    openAiChatThread({ threadId: newAiChatThreadId, shouldOpenInFullPage });

    if (directMessageWorkspaceMemberIds?.length === 0) {
      store.set(
        aiChatNewThreadRecipientFieldShouldFocusFamilyState.atomFamily({
          threadId: newAiChatThreadId,
        }),
        true,
      );
    } else {
      store.set(
        aiChatComposerShouldFocusFamilyState.atomFamily({
          threadId: newAiChatThreadId,
        }),
        true,
      );
    }

    return newAiChatThreadId;
  };

  return { switchToNewAiChat };
};
