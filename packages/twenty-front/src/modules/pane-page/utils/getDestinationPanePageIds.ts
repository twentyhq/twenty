import { isDefined } from 'twenty-shared/utils';

import { INITIAL_PANE_PAGE_IDS } from '@/pane-page/constants/InitialPanePageIds';
import { type PanePageHistoryEntry } from '@/pane-page/types/PanePageHistoryEntry';
import { type PanePageIds } from '@/pane-page/types/PanePageIds';
import { getPanePathnames } from '@/pane-page/utils/getPanePathnames';

export const getDestinationPanePageIds = ({
  currentPanePageHistoryEntry,
  destinationPathname,
  newPanePageIds,
  isSecondPanePageMovedToFirst = false,
}: {
  currentPanePageHistoryEntry:
    | Pick<PanePageHistoryEntry, 'pathname' | 'panePageIds'>
    | undefined;
  destinationPathname: string | undefined;
  newPanePageIds: { first: string; second: string };
  isSecondPanePageMovedToFirst?: boolean;
}): PanePageIds => {
  const destinationPanePathnames = getPanePathnames(destinationPathname);
  const hasDestinationSecondPane = isDefined(destinationPanePathnames.second);

  if (!isDefined(currentPanePageHistoryEntry)) {
    return {
      first: INITIAL_PANE_PAGE_IDS.first,
      second: hasDestinationSecondPane ? newPanePageIds.second : null,
    };
  }

  const { panePageIds } = currentPanePageHistoryEntry;
  const currentPanePathnames = getPanePathnames(
    currentPanePageHistoryEntry.pathname,
  );

  if (isSecondPanePageMovedToFirst && isDefined(panePageIds.second)) {
    return { first: panePageIds.second, second: newPanePageIds.second };
  }

  const isFirstPanePageKept =
    destinationPanePathnames.first === currentPanePathnames.first;
  const isSecondPanePageKept =
    isDefined(panePageIds.second) &&
    destinationPanePathnames.second === currentPanePathnames.second;
  const destinationSecondPanePageId = isSecondPanePageKept
    ? panePageIds.second
    : newPanePageIds.second;

  return {
    first: isFirstPanePageKept ? panePageIds.first : newPanePageIds.first,
    second: hasDestinationSecondPane ? destinationSecondPanePageId : null,
  };
};
