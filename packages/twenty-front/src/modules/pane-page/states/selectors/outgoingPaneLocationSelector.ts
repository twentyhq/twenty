import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { pendingPanePageNavigationState } from '@/pane-page/states/pendingPanePageNavigationState';
import { getCurrentPanePageHistoryEntry } from '@/pane-page/utils/getCurrentPanePageHistoryEntry';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

export const outgoingPaneLocationSelector = createAtomSelector({
  key: 'pane-page/outgoingPaneLocationSelector',
  get: ({ get }) =>
    get(pendingPanePageNavigationState)?.isHistoryNavigation === true
      ? getCurrentPanePageHistoryEntry(get(panePageHistoryState))
      : undefined,
});
