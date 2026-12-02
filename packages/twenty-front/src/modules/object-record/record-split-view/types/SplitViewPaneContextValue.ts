import { type RecordShowParentView } from '@/context-store/types/RecordShowParentView';
import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';

export type SplitViewPaneContextValue = {
  pane: SplitViewPane;
  isOtherPaneList: boolean;
  isOtherPaneHidden: boolean;
  toggleOtherPane: (() => void) | undefined;
  navigate: (target: {
    path: string;
    shouldStayInPane?: boolean;
    parentView?: RecordShowParentView;
  }) => SplitViewPane | null;
  closeSecondPane: () => void;
};
