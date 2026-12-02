import { SidePanelPages } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { getSplitViewPaneContextStoreInstanceId } from '@/object-record/record-split-view/utils/getSplitViewPaneContextStoreInstanceId';
import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';
import { currentPageLayoutIdsSelector } from '@/app/routing/states/currentPageLayoutIdsSelector';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const commandMenuEditTargetSelector = createAtomSelector<{
  pane: SplitViewPane | null;
  contextStoreInstanceId: string;
  pageLayoutId: string | null | undefined;
}>({
  key: 'commandMenuEditTargetSelector',
  get: ({ get }) => {
    const page = get(sidePanelNavigationStackState).at(-1);

    const isEditing = page?.page === SidePanelPages.CommandMenuEdit;
    const pane = isEditing ? page.commandMenuEditPane : undefined;

    return {
      pane: isEditing ? (pane ?? 'first') : null,
      contextStoreInstanceId: getSplitViewPaneContextStoreInstanceId(
        pane ?? 'first',
      ),
      pageLayoutId: isDefined(pane)
        ? get(currentPageLayoutIdsSelector)[pane]
        : undefined,
    };
  },
  areEqual: isDeeplyEqual,
});
