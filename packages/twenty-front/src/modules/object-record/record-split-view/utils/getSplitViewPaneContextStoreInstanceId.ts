import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { SPLIT_VIEW_SECOND_PANE_INSTANCE_ID } from '@/object-record/record-split-view/constants/SplitViewSecondPaneInstanceId';
import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';

export const getSplitViewPaneContextStoreInstanceId = (pane: SplitViewPane) =>
  pane === 'second'
    ? SPLIT_VIEW_SECOND_PANE_INSTANCE_ID
    : MAIN_CONTEXT_STORE_INSTANCE_ID;
