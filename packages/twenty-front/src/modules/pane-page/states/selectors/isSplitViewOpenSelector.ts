import { isDefined } from 'twenty-shared/utils';

import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { getCurrentPanePageHistoryEntry } from '@/pane-page/utils/getCurrentPanePageHistoryEntry';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

export const isSplitViewOpenSelector = createAtomSelector<boolean>({
  key: 'pane-page/isSplitViewOpenSelector',
  get: ({ get }) =>
    isDefined(
      getCurrentPanePageHistoryEntry(get(panePageHistoryState))?.panePageIds
        .second,
    ),
});
