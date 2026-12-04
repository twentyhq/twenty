import { INITIAL_PANE_PAGE_IDS } from '@/pane-page/constants/InitialPanePageIds';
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
      panePageIds:
        getCurrentPanePageHistoryEntry(get(panePageHistoryState))
          ?.panePageIds ?? INITIAL_PANE_PAGE_IDS,
      focusedPanePosition: get(focusedPanePositionState),
    }),
});
