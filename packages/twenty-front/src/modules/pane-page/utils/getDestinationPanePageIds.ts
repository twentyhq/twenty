import { isDefined } from 'twenty-shared/utils';

import { INITIAL_PANE_PAGE_IDS } from '@/pane-page/constants/InitialPanePageIds';
import { type PanePageHistoryEntry } from '@/pane-page/types/PanePageHistoryEntry';
import { type PanePageIds } from '@/pane-page/types/PanePageIds';
import { getPanePathnames } from '@/pane-page/utils/getPanePathnames';

export const getDestinationPanePageIds = ({
  currentPanePageHistoryEntry,
  destinationPathname,
  newPanePageIds,
}: {
  currentPanePageHistoryEntry:
    | Pick<PanePageHistoryEntry, 'pathname' | 'panePageIds'>
    | undefined;
  destinationPathname: string | undefined;
  newPanePageIds: { first: string; second: string };
}): PanePageIds => {
  const destinationPanePathnames = getPanePathnames(destinationPathname);
  const newSecondPanePageId = isDefined(destinationPanePathnames.second)
    ? newPanePageIds.second
    : null;

  if (!isDefined(currentPanePageHistoryEntry)) {
    return { first: INITIAL_PANE_PAGE_IDS.first, second: newSecondPanePageId };
  }

  const { panePageIds } = currentPanePageHistoryEntry;
  const currentPanePathnames = getPanePathnames(
    currentPanePageHistoryEntry.pathname,
  );

  const isSecondPanePageKept =
    destinationPanePathnames.second === currentPanePathnames.second;
  const secondPanePageId =
    (isSecondPanePageKept ? panePageIds.second : null) ?? newSecondPanePageId;

  if (destinationPanePathnames.first === currentPanePathnames.first) {
    return { first: panePageIds.first, second: secondPanePageId };
  }

  const isSecondPanePageMovedToFirst =
    destinationPanePathnames.first === currentPanePathnames.second;

  if (isSecondPanePageMovedToFirst && isDefined(panePageIds.second)) {
    return { first: panePageIds.second, second: newSecondPanePageId };
  }

  const isFirstPanePageMovedToSecond =
    destinationPanePathnames.second === currentPanePathnames.first;

  if (isFirstPanePageMovedToSecond) {
    return { first: newPanePageIds.first, second: panePageIds.first };
  }

  return { first: newPanePageIds.first, second: secondPanePageId };
};
