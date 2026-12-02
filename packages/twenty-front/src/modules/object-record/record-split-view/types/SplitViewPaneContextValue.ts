import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';

export type SplitViewPaneContextValue = {
  pane: SplitViewPane;
  isOtherPaneList: boolean;
  isOtherPaneHidden: boolean;
  toggleOtherPane: () => void;
  navigate: (target: {
    path: string;
    shouldStayInPane?: boolean;
  }) => SplitViewPane | null;
  closeSecondPane: () => void;
};
