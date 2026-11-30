import { isDefined } from 'twenty-shared/utils';

import { type AiChatFormContextRegistration } from '@/ai-chat/types/AiChatFormContextRegistration';
import { isSidePanelItemKeepingAiChatFormContext } from '@/ai-chat/utils/isSidePanelItemKeepingAiChatFormContext';
import { type SidePanelNavigationStackItem } from '@/side-panel/states/sidePanelNavigationStackState';

export const isAiChatFormContextRegistrationActive = ({
  registration,
  pathname,
  isSidePanelOpened,
  currentSidePanelPage,
}: {
  registration: Pick<
    AiChatFormContextRegistration,
    'mainPath' | 'sidePanelPageId' | 'isReplacedInSidePanel'
  >;
  pathname: string;
  isSidePanelOpened: boolean;
  currentSidePanelPage: SidePanelNavigationStackItem | undefined;
}): boolean => {
  if (registration.mainPath !== pathname) {
    return false;
  }

  if (!isDefined(registration.sidePanelPageId)) {
    return true;
  }

  if (!isSidePanelOpened) {
    return false;
  }

  if (registration.isReplacedInSidePanel) {
    return isSidePanelItemKeepingAiChatFormContext(currentSidePanelPage);
  }

  return currentSidePanelPage?.pageId === registration.sidePanelPageId;
};
