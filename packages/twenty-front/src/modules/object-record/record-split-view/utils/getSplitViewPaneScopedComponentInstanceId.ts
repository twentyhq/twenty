import { SPLIT_VIEW_SECOND_PANE_INSTANCE_ID } from '@/object-record/record-split-view/constants/SplitViewSecondPaneInstanceId';
import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';

export const getSplitViewPaneScopedComponentInstanceId = ({
  componentInstanceId,
  pane,
}: {
  componentInstanceId: string;
  pane: SplitViewPane | undefined;
}) =>
  pane === 'second'
    ? `${SPLIT_VIEW_SECOND_PANE_INSTANCE_ID}-${componentInstanceId}`
    : componentInstanceId;
