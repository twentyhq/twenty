import { type RecordShowParentView } from '@/context-store/types/RecordShowParentView';
import { isString } from '@sniptt/guards';
import { createPath, parsePath, resolvePath, type To } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';
import { type SplitViewRoute } from '@/object-record/record-split-view/types/SplitViewRoute';
import { buildSplitViewHistoryStateAfterNavigation } from '@/object-record/record-split-view/utils/buildSplitViewHistoryStateAfterNavigation';
import { buildSplitViewPathFromPaneLocations } from '@/app/routing/split-view/utils/buildSplitViewPathFromPaneLocations';
import { buildLocationStateWithSplitViewHistoryState } from '@/object-record/record-split-view/utils/buildLocationStateWithSplitViewHistoryState';

export const buildSplitViewNavigationFromPane = ({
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
  const { firstPaneLocation, secondPaneLocation } = paneLocations;
  const currentPaneLocation =
    pane === 'first' ? firstPaneLocation : secondPaneLocation;
  const destinationLocation = resolvePath(
    isString(to) ? parsePath(to) : to,
    currentPaneLocation.pathname,
  );
  const isDestinationInCurrentPane =
    shouldStayInPane ||
    destinationLocation.pathname === currentPaneLocation.pathname;
  const destinationPane = isDestinationInCurrentPane ? pane : 'second';
  const shouldMoveSecondPaneToFirst =
    !isDestinationInCurrentPane &&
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
    return { to, state, destinationPane: null };
  }

  return {
    to: path,
    state: buildLocationStateWithSplitViewHistoryState({
      state,
      splitViewHistoryState: buildSplitViewHistoryStateAfterNavigation({
        currentSplitViewHistoryState: splitViewHistoryState,
        secondPaneRevealId:
          !shouldStayInPane && destinationPane === 'second'
            ? navigationId
            : undefined,
        displacedListPath: shouldMoveSecondPaneToFirst
          ? createPath(firstPaneLocation)
          : undefined,
        destinationPane,
        shouldKeepDestinationParentView:
          isDestinationInCurrentPane ||
          destinationLocation.pathname === secondPaneLocation.pathname,
        parentView,
      }),
    }),
    destinationPane,
  };
};
