import { type ActiveSidePanelPage } from '@/side-panel/types/SidePanelPage';
import { OpenRecordIn, SidePanelPages } from 'twenty-shared/types';

type RecordOpeningDestination =
  | { type: 'side-panel'; shouldResetNavigationStack: boolean }
  | { type: 'show-page'; shouldCloseSidePanel: boolean };

export const getRecordOpeningDestination = ({
  openRecordIn,
  isInSidePanel,
  shouldResetSidePanelNavigationStack,
  currentSidePanelPage,
}: {
  openRecordIn: OpenRecordIn;
  isInSidePanel: boolean;
  shouldResetSidePanelNavigationStack: boolean;
  currentSidePanelPage: ActiveSidePanelPage;
}): RecordOpeningDestination => {
  if (isInSidePanel) {
    return { type: 'side-panel', shouldResetNavigationStack: false };
  }

  if (openRecordIn === OpenRecordIn.SIDE_PANEL) {
    return {
      type: 'side-panel',
      shouldResetNavigationStack: shouldResetSidePanelNavigationStack,
    };
  }

  return {
    type: 'show-page',
    shouldCloseSidePanel: currentSidePanelPage !== SidePanelPages.AskAI,
  };
};
