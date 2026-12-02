import { type RecordShowParentView } from '@/context-store/types/RecordShowParentView';
import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';

export type SplitViewHistoryState = {
  initialListPath?: string;
  secondPaneRevealId?: string;
  standaloneRecordPathname?: string;
  parentViews?: Partial<Record<SplitViewPane, RecordShowParentView>>;
};
