import { type RecordShowParentView } from '@/context-store/types/RecordShowParentView';
import { isString } from '@sniptt/guards';
import { createPath, parsePath, resolvePath, type To } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';
import { type SplitViewRoute } from '@/object-record/record-split-view/types/SplitViewRoute';
import { getNextSplitViewHistoryState } from '@/object-record/record-split-view/utils/getNextSplitViewHistoryState';
import { getSplitViewPath } from '@/object-record/record-split-view/utils/getSplitViewPath';
import { getStateWithSplitViewHistoryState } from '@/object-record/record-split-view/utils/getStateWithSplitViewHistoryState';

export const getSplitViewNavigation = ({
  pane,
  splitView: { paneLocations, splitViewHistoryState },
  to,
  state,
  shouldStayInPane = false,
  parentView,
}: {
  pane: SplitViewPane;
  splitView: SplitViewRoute;
  to: To;
  state?: unknown;
  shouldStayInPane?: boolean;
  parentView?: RecordShowParentView;
}) => {
  const fullPageNavigation = {
    to,
    state,
    destinationPane: null,
  };
  const { firstPaneLocation, secondPaneLocation } = paneLocations;
  const currentPaneLocation =
    pane === 'first' ? firstPaneLocation : secondPaneLocation;
  const destination = isString(to) ? parsePath(to) : to;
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
    firstPaneLocation.type === 'list';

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
      splitViewHistoryState: getNextSplitViewHistoryState({
        currentState: splitViewHistoryState,
        displacedListPath: shouldMoveSecondPaneToFirst
          ? createPath(firstPaneLocation)
          : undefined,
        destinationPane,
        keepDestinationParentView:
          staysInCurrentPane ||
          destinationLocation.pathname === secondPaneLocation.pathname,
        parentView,
      }),
    }),
    destinationPane,
  };
};
