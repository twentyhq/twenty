import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { getCurrentPanePageHistoryEntry } from '@/pane-page/utils/getCurrentPanePageHistoryEntry';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

export const splitViewOriginListObjectNamePluralSelector = createAtomSelector({
  key: 'pane-page/splitViewOriginListObjectNamePluralSelector',
  get: ({ get }) =>
    getCurrentPanePageHistoryEntry(get(panePageHistoryState))
      ?.splitViewOriginListObjectNamePlural,
});
