import { type RecordShowParentView } from '@/context-store/types/RecordShowParentView';
import { isString } from '@sniptt/guards';
import { createPath, parsePath, resolvePath, type To } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';
import { type SplitViewRoute } from '@/object-record/record-split-view/types/SplitViewRoute';
import { getNextSplitViewHistoryState } from '@/object-record/record-split-view/utils/getNextSplitViewHistoryState';
import { buildSplitViewPathFromPaneLocations } from '@/app/routing/split-view/utils/buildSplitViewPathFromPaneLocations';
import { getStateWithSplitViewHistoryState } from '@/object-record/record-split-view/utils/getStateWithSplitViewHistoryState';

export const getSplitViewNavigation = ({
  pane,
  splitView: { paneLocations, splitViewHistoryState },
  to,
  state,
  shouldStayInPane = false,
  navigationId,
  parentView,
}: {
  pane: SplitViewPane;
  splitView: SplitViewRoute;
  to: To;
  state?: unknown;
  shouldStayInPane?: boolean;
  navigationId?: string;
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
  const shouldStayInCurrentPane =
    shouldStayInPane ||
    destinationLocation.pathname === currentPaneLocation.pathname;
  const destinationPane = shouldStayInCurrentPane ? pane : 'second';
  const shouldMoveSecondPaneToFirst =
    !shouldStayInCurrentPane &&
    pane === 'second' &&
    firstPaneLocation.type === 'list';

  const retainedFirstPaneLocation = shouldMoveSecondPaneToFirst
    ? secondPaneLocation
    : firstPaneLocation;
  const path = buildSplitViewPathFromPaneLocations({
    firstPaneLocation:
      destinationPane === 'first'
        ? destinationLocation
        : retainedFirstPaneLocation,
    secondPaneLocation:
      destinationPane === 'second' ? destinationLocation : secondPaneLocation,
  });

  if (!isDefined(path)) {
    return fullPageNavigation;
  }

  return {
    to: path,
    state: getStateWithSplitViewHistoryState({
      state,
      splitViewHistoryState: getNextSplitViewHistoryState({
        currentState: splitViewHistoryState,
        secondPaneRevealId:
          !shouldStayInPane && destinationPane === 'second'
            ? navigationId
            : undefined,
        displacedListPath: shouldMoveSecondPaneToFirst
          ? createPath(firstPaneLocation)
          : undefined,
        destinationPane,
        shouldKeepDestinationParentView:
          shouldStayInCurrentPane ||
          destinationLocation.pathname === secondPaneLocation.pathname,
        parentView,
      }),
    }),
    destinationPane,
  };
};
