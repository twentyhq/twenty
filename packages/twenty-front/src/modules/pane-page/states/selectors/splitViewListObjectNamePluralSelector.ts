import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { getCurrentPanePageHistoryEntry } from '@/pane-page/utils/getCurrentPanePageHistoryEntry';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

export const splitViewListObjectNamePluralSelector = createAtomSelector({
  key: 'pane-page/splitViewListObjectNamePluralSelector',
  get: ({ get }) =>
    getCurrentPanePageHistoryEntry(get(panePageHistoryState))
      ?.splitViewListObjectNamePlural,
});
