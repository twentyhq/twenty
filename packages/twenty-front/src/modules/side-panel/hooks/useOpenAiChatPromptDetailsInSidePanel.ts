import { useStore } from 'jotai';
import { useCallback } from 'react';
import { SidePanelPages } from 'twenty-shared/types';
import { type IconComponent } from 'twenty-ui/icon';
import { v4 } from 'uuid';

import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { sidePanelAiChatPromptDetailsComponentState } from '@/side-panel/pages/ai-chat-prompt-details/states/sidePanelAiChatPromptDetailsComponentState';

export const useOpenAiChatPromptDetailsInSidePanel = () => {
  const store = useStore();
  const { navigateSidePanelMenu } = useSidePanelMenu();

  const openAiChatPromptDetailsInSidePanel = useCallback(
    ({
      threadId,
      messageId,
      title,
      Icon,
    }: {
      threadId: string;
      messageId: string;
      title: string;
      Icon: IconComponent;
    }) => {
      const pageId = v4();

      store.set(
        sidePanelAiChatPromptDetailsComponentState.atomFamily({
          instanceId: pageId,
        }),
        { threadId, messageId },
      );

      navigateSidePanelMenu({
        page: SidePanelPages.AiChatPromptDetails,
        pageTitle: title,
        pageIcon: Icon,
        pageId,
      });
    },
    [navigateSidePanelMenu, store],
  );

  return { openAiChatPromptDetailsInSidePanel };
};
