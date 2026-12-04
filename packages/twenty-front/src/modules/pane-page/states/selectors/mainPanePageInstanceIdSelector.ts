import { INITIAL_PANE_PAGE_INSTANCE_IDS } from '@/pane-page/constants/InitialPanePageInstanceIds';
import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { getCurrentPanePageHistoryEntry } from '@/pane-page/utils/getCurrentPanePageHistoryEntry';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

export const mainPanePageInstanceIdSelector = createAtomSelector<string>({
  key: 'pane-page/mainPanePageInstanceIdSelector',
  get: ({ get }) => {
    const panePageInstanceIds =
      getCurrentPanePageHistoryEntry(get(panePageHistoryState))
        ?.panePageInstanceIds ?? INITIAL_PANE_PAGE_INSTANCE_IDS;

    return (
      panePageInstanceIds[get(focusedPanePositionState)] ??
      panePageInstanceIds.first
    );
  },
});
