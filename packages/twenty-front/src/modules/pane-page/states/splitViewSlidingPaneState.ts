import { type SplitViewSlidingPane } from '@/pane-page/types/SplitViewSlidingPane';
import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const splitViewSlidingPaneState =
  createAtomState<SplitViewSlidingPane | null>({
    key: 'pane-page/splitViewSlidingPaneState',
    defaultValue: null,
  });
