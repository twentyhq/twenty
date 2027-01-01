import { isDefined } from 'twenty-shared/utils';

import { type PanePageHistory } from '@/pane-page/types/PanePageHistory';

export const getSecondPaneHistoryStartIndex = ({
  entries,
  currentEntryIndex,
}: Pick<PanePageHistory, 'entries' | 'currentEntryIndex'>) => {
  const firstPanePageId = entries[currentEntryIndex]?.panePageIds.first;

  for (let entryIndex = currentEntryIndex - 1; entryIndex >= 0; entryIndex--) {
    const { panePageIds } = entries[entryIndex];

    if (
      panePageIds.first !== firstPanePageId ||
      !isDefined(panePageIds.second)
    ) {
      return entryIndex + 1;
    }
  }

  return 0;
};
