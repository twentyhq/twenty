import { isDefined } from 'twenty-shared/utils';

import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { type PanePosition } from '@/pane-page/types/PanePosition';

export const getAiChatContextStoreInstanceId = ({
  aiChatPagePanePosition,
  isSplitViewOpen,
  isSidePanelOpened,
  currentSidePanelPageId,
}: {
  aiChatPagePanePosition: PanePosition | null;
  isSplitViewOpen: boolean;
  isSidePanelOpened: boolean;
  currentSidePanelPageId: string | undefined;
}): string => {
  if (!isDefined(aiChatPagePanePosition)) {
    return MAIN_CONTEXT_STORE_INSTANCE_ID;
  }

  if (isSidePanelOpened && isDefined(currentSidePanelPageId)) {
    return currentSidePanelPageId;
  }

  if (!isSplitViewOpen) {
    return MAIN_CONTEXT_STORE_INSTANCE_ID;
  }

  return aiChatPagePanePosition === 'first' ? 'second' : 'first';
};
