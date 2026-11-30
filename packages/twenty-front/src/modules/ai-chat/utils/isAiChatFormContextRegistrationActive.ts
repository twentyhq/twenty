import { isDefined } from 'twenty-shared/utils';

import { SIDE_PANEL_PAGES_KEEPING_AI_CHAT_FORM_CONTEXT } from '@/ai-chat/constants/SidePanelPagesKeepingAiChatFormContext';
import { type AiChatFormContextRegistration } from '@/ai-chat/types/AiChatFormContextRegistration';
import { type SidePanelNavigationStackItem } from '@/side-panel/states/sidePanelNavigationStackState';

export const isAiChatFormContextRegistrationActive = ({
  registration,
  pathname,
  isSidePanelOpened,
  currentSidePanelPage,
}: {
  registration: AiChatFormContextRegistration;
  pathname: string;
  isSidePanelOpened: boolean;
  currentSidePanelPage: SidePanelNavigationStackItem | undefined;
}) => {
  if (registration.mainPath !== pathname) {
    return false;
  }

  if (!isDefined(registration.sidePanelPageId)) {
    return true;
  }

  if (!isSidePanelOpened || !isDefined(currentSidePanelPage)) {
    return false;
  }

  return registration.isDetachedFromSidePanel
    ? SIDE_PANEL_PAGES_KEEPING_AI_CHAT_FORM_CONTEXT.includes(
        currentSidePanelPage.page,
      )
    : currentSidePanelPage.pageId === registration.sidePanelPageId;
};
