import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';

export const getNextHiddenSplitViewPane = ({
  hiddenPane,
  pane,
  action,
}: {
  hiddenPane: SplitViewPane | null;
  pane: SplitViewPane;
  action: 'toggle' | 'reveal';
}) => {
  if (hiddenPane === pane) {
    return null;
  }
  return action === 'toggle' ? pane : hiddenPane;
};
