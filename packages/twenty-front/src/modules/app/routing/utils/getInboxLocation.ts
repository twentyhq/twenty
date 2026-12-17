import { type Path } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { parseSplitViewPaneLocationsFromPath } from '@/app/routing/split-view/utils/parseSplitViewPaneLocationsFromPath';
import { INBOX_RECORD_INDEX_PATH } from '@/app/routing/constants/InboxRecordIndexPath';
import { getInboxRoute } from '@/app/routing/utils/getInboxRoute';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { isMatchingPathname } from '~/utils/isMatchingPathname';

export const getInboxLocation = ({
  location,
  focusedPanePosition,
}: {
  location: Path;
  focusedPanePosition: PanePosition;
}) => {
  const panes = parseSplitViewPaneLocationsFromPath(location);
  const focusedLocation =
    focusedPanePosition === 'second'
      ? (panes?.secondPaneLocation ?? location)
      : (panes?.firstPaneLocation ?? location);
  const focusedRoute = getInboxRoute(focusedLocation.pathname);

  if (!isDefined(focusedRoute)) {
    return;
  }

  if (
    isDefined(panes) &&
    focusedPanePosition === 'second' &&
    isDefined(focusedRoute.threadId) &&
    isMatchingPathname(
      panes.firstPaneLocation.pathname,
      INBOX_RECORD_INDEX_PATH,
    )
  ) {
    return panes.firstPaneLocation;
  }

  return focusedLocation;
};
