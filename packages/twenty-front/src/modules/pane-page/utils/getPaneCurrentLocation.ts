import { type useStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';

import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { getCurrentPanePageHistoryEntry } from '@/pane-page/utils/getCurrentPanePageHistoryEntry';

export const getPaneCurrentLocation = ({
  store,
  panePosition,
  panePageId,
}: {
  store: ReturnType<typeof useStore>;
  panePosition: PanePosition;
  panePageId: string | undefined;
}) => {
  const currentPanePageHistoryEntry = getCurrentPanePageHistoryEntry(
    store.get(panePageHistoryState.atom),
  );

  const hasPanePageLeftPane =
    isDefined(panePageId) &&
    currentPanePageHistoryEntry?.panePageIds[panePosition] !== panePageId;

  return hasPanePageLeftPane ? undefined : currentPanePageHistoryEntry;
};
