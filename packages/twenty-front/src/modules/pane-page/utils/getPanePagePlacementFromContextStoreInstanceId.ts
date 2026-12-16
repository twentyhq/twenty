import { type useStore } from 'jotai';

import { contextStoreEntryIdByInstanceIdFamilySelector } from '@/context-store/states/selectors/contextStoreEntryIdByInstanceIdFamilySelector';
import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { type PanePagePlacement } from '@/pane-page/types/PanePagePlacement';
import { getCurrentPanePageHistoryEntry } from '@/pane-page/utils/getCurrentPanePageHistoryEntry';

export const getPanePagePlacementFromContextStoreInstanceId = ({
  store,
  contextStoreInstanceId,
}: {
  store: ReturnType<typeof useStore>;
  contextStoreInstanceId: string;
}): PanePagePlacement | null => {
  const panePageId = store.get(
    contextStoreEntryIdByInstanceIdFamilySelector.selectorFamily(
      contextStoreInstanceId,
    ),
  );
  const panePageIds = getCurrentPanePageHistoryEntry(
    store.get(panePageHistoryState.atom),
  )?.panePageIds;

  if (panePageIds?.first === panePageId) {
    return { panePageId, panePosition: 'first' };
  }

  if (panePageIds?.second === panePageId) {
    return { panePageId, panePosition: 'second' };
  }

  return null;
};
