import { SidePanelPages } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { SPLIT_VIEW_SECOND_PANE_INSTANCE_ID } from '@/object-record/record-split-view/constants/SplitViewSecondPaneInstanceId';
import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';
import { currentPageLayoutIdsSelector } from '@/page-layout/states/selectors/currentPageLayoutIdsSelector';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const commandMenuEditTargetSelector = createAtomSelector<{
  pane: SplitViewPane | undefined;
  contextStoreInstanceId: string;
  pageLayoutId: string | null | undefined;
} | null>({
  key: 'commandMenuEditTargetSelector',
  get: ({ get }) => {
    const page = get(sidePanelNavigationStackState).at(-1);

    if (page?.page !== SidePanelPages.CommandMenuEdit) {
      return null;
    }

    const pane = page.commandMenuEditPane;

    return {
      pane,
      contextStoreInstanceId:
        pane === 'second'
          ? SPLIT_VIEW_SECOND_PANE_INSTANCE_ID
          : MAIN_CONTEXT_STORE_INSTANCE_ID,
      pageLayoutId: isDefined(pane)
        ? get(currentPageLayoutIdsSelector)[pane]
        : undefined,
    };
  },
  areEqual: isDeeplyEqual,
});
