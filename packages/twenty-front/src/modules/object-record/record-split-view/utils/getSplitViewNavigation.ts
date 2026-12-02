import { isNonEmptyString, isString } from '@sniptt/guards';
import { createPath, parsePath, resolvePath, type To } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';
import { type SplitViewState } from '@/object-record/record-split-view/types/SplitViewState';
import { matchRecordPagePath } from '@/object-record/utils/matchRecordPagePath';
import { getSplitViewPath } from '@/object-record/record-split-view/utils/getSplitViewPath';
import { getStateWithSplitViewHistoryState } from '@/object-record/record-split-view/utils/getStateWithSplitViewHistoryState';

export const getSplitViewNavigation = ({
  pane,
  splitView: { paneLocations, splitViewHistoryState },
  to,
  state,
  shouldStayInPane = false,
}: {
  pane: SplitViewPane;
  splitView: Pick<SplitViewState, 'paneLocations' | 'splitViewHistoryState'>;
  to: To;
  state?: unknown;
  shouldStayInPane?: boolean;
}) => {
  const fullPageNavigation = {
    to,
    state,
    destinationPane: null,
    movesSecondPaneRecordToFirst: false,
  };
  const { firstPaneLocation, secondPaneLocation } = paneLocations;
  const currentPaneLocation =
    pane === 'first' ? firstPaneLocation : secondPaneLocation;
  const destination = isString(to) ? parsePath(to) : to;
  const destinationPathname = isNonEmptyString(destination.pathname)
    ? destination.pathname
    : currentPaneLocation.pathname;

  if (!isDefined(matchRecordPagePath(destinationPathname))) {
    return fullPageNavigation;
  }

  const destinationLocation = resolvePath(
    destination,
    currentPaneLocation.pathname,
  );
  const staysInCurrentPane =
    shouldStayInPane ||
    destinationLocation.pathname === currentPaneLocation.pathname;
  const destinationPane = staysInCurrentPane ? pane : 'second';
  const shouldMoveSecondPaneToFirst =
    !staysInCurrentPane &&
    pane === 'second' &&
    matchRecordPagePath(firstPaneLocation.pathname)?.type === 'list';

  const path = getSplitViewPath(
    destinationPane === 'first'
      ? { firstPaneLocation: destinationLocation, secondPaneLocation }
      : {
          firstPaneLocation: shouldMoveSecondPaneToFirst
            ? secondPaneLocation
            : firstPaneLocation,
          secondPaneLocation: destinationLocation,
        },
  );

  if (!isDefined(path)) {
    return fullPageNavigation;
  }

  return {
    to: path,
    state: getStateWithSplitViewHistoryState({
      state,
      splitViewHistoryState: shouldMoveSecondPaneToFirst
        ? { initialListPath: createPath(firstPaneLocation) }
        : splitViewHistoryState,
    }),
    destinationPane,
    movesSecondPaneRecordToFirst:
      shouldMoveSecondPaneToFirst &&
      matchRecordPagePath(secondPaneLocation.pathname)?.type === 'record',
  };
};
