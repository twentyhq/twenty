import { type Store } from 'jotai/vanilla/store';
import { isDefined } from 'twenty-shared/utils';

import { recordIndexViewTypeState } from '@/object-record/record-index/states/recordIndexViewTypeState';
import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { getCurrentPanePageHistoryEntry } from '@/pane-page/utils/getCurrentPanePageHistoryEntry';
import { isPanePageScopedId } from '@/pane-page/utils/isPanePageScopedId';
import { isRecordPromotedFromIndexSplit } from '@/pane-page/utils/isRecordPromotedFromIndexSplit';

export const getRestoredRecordIndexId = ({
  store,
  recordIndexId,
}: {
  store: Store;
  recordIndexId: string;
}) => {
  const panePageHistory = store.get(panePageHistoryState.atom);
  const currentEntry = getCurrentPanePageHistoryEntry(panePageHistory);
  const nextEntry = panePageHistory.entries.at(
    panePageHistory.currentEntryIndex + 1,
  );

  if (
    !isDefined(currentEntry) ||
    !isDefined(nextEntry) ||
    !isRecordPromotedFromIndexSplit({
      indexSplitEntry: currentEntry,
      firstPanePageId: nextEntry.panePageIds.first,
    }) ||
    !isPanePageScopedId({
      id: recordIndexId,
      panePageId: currentEntry.panePageIds.first,
    })
  ) {
    return;
  }

  const cachedViewType = store.get(
    recordIndexViewTypeState.atomFamily({ instanceId: recordIndexId }),
  );

  return isDefined(cachedViewType) ? recordIndexId : undefined;
};
