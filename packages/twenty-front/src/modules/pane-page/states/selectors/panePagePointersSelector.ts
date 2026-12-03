import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

import { INITIAL_PANE_PAGE_INSTANCE_IDS } from '@/pane-page/constants/InitialPanePageInstanceIds';
import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { type PanePagePointers } from '@/pane-page/types/PanePagePointers';
import { getCurrentPanePageHistoryEntry } from '@/pane-page/utils/getCurrentPanePageHistoryEntry';
import { getPanePagePointers } from '@/pane-page/utils/getPanePagePointers';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

export const panePagePointersSelector = createAtomSelector<PanePagePointers>({
  key: 'pane-page/panePagePointersSelector',
  get: ({ get }) =>
    getPanePagePointers({
      panePageInstanceIds:
        getCurrentPanePageHistoryEntry(get(panePageHistoryState))
          ?.panePageInstanceIds ?? INITIAL_PANE_PAGE_INSTANCE_IDS,
      focusedPanePosition: get(focusedPanePositionState),
    }),
  areEqual: isDeeplyEqual,
});
