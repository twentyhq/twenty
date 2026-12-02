import { isDefined } from 'twenty-shared/utils';

import { currentPageLayoutIdsSelector } from '@/app/routing/states/currentPageLayoutIdsSelector';
import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';
import { getSplitViewPaneContextStoreInstanceId } from '@/object-record/record-split-view/utils/getSplitViewPaneContextStoreInstanceId';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const sidePanelTargetSelector = createAtomSelector<{
  pane: SplitViewPane | null;
  contextStoreInstanceId: string;
  pageLayoutId: string | null | undefined;
}>({
  key: 'sidePanelTargetSelector',
  get: ({ get }) => {
    const pane = get(sidePanelNavigationStackState).at(-1)?.targetPane ?? null;

    return {
      pane,
      contextStoreInstanceId: isDefined(pane)
        ? getSplitViewPaneContextStoreInstanceId(pane)
        : MAIN_CONTEXT_STORE_INSTANCE_ID,
      pageLayoutId: isDefined(pane)
        ? get(currentPageLayoutIdsSelector)[pane]
        : undefined,
    };
  },
  areEqual: isDeeplyEqual,
});
