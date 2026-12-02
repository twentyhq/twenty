import { SidePanelPages } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { getSplitViewPaneContextStoreInstanceId } from '@/object-record/record-split-view/utils/getSplitViewPaneContextStoreInstanceId';
import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';
import { currentPageLayoutIdsSelector } from '@/app/routing/states/currentPageLayoutIdsSelector';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const commandMenuEditTargetSelector = createAtomSelector<{
  isEditing: boolean;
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
      isEditing,
      pane: pane ?? null,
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
