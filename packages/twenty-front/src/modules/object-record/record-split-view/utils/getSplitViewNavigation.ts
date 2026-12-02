import { createPath, matchPath } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type SplitViewHistoryState } from '@/object-record/record-split-view/types/SplitViewHistoryState';
import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';
import { type SplitViewPaneLocation } from '@/object-record/record-split-view/types/SplitViewPaneLocation';
import { type SplitViewPaneLocations } from '@/object-record/record-split-view/types/SplitViewPaneLocations';
import { getSplitViewPath } from '@/object-record/record-split-view/utils/getSplitViewPath';

type SplitViewNavigation = {
  path: string;
  destinationPane: SplitViewPane;
  splitViewHistoryState: SplitViewHistoryState;
};

const toSplitViewNavigation = ({
  paneLocations,
  destinationPane,
  splitViewHistoryState,
}: Omit<SplitViewNavigation, 'path'> & {
  paneLocations: SplitViewPaneLocations;
}): SplitViewNavigation | null => {
  const path = getSplitViewPath(paneLocations);

  return isDefined(path)
    ? { path, destinationPane, splitViewHistoryState }
    : null;
};

export const getSplitViewNavigation = ({
  pane,
  paneLocations,
  splitViewHistoryState,
  destinationLocation,
  shouldStayInPane = false,
}: {
  pane: SplitViewPane;
  paneLocations: SplitViewPaneLocations;
  splitViewHistoryState: SplitViewHistoryState;
  destinationLocation: SplitViewPaneLocation;
  shouldStayInPane?: boolean;
}): SplitViewNavigation | null => {
  const currentPaneLocation =
    pane === 'first'
      ? paneLocations.firstPaneLocation
      : paneLocations.secondPaneLocation;

  if (
    shouldStayInPane ||
    destinationLocation.pathname === currentPaneLocation.pathname
  ) {
    return toSplitViewNavigation({
      paneLocations:
        pane === 'first'
          ? { ...paneLocations, firstPaneLocation: destinationLocation }
          : { ...paneLocations, secondPaneLocation: destinationLocation },
      destinationPane: pane,
      splitViewHistoryState,
    });
  }

  const isFirstPaneList = isDefined(
    matchPath(
      AppPath.RecordIndexPage,
      paneLocations.firstPaneLocation.pathname,
    ),
  );

  if (pane === 'second' && isFirstPaneList) {
    return toSplitViewNavigation({
      paneLocations: {
        firstPaneLocation: paneLocations.secondPaneLocation,
        secondPaneLocation: destinationLocation,
      },
      destinationPane: 'second',
      splitViewHistoryState: {
        initialListPath: createPath(paneLocations.firstPaneLocation),
        secondPaneTrail: [],
      },
    });
  }

  return toSplitViewNavigation({
    paneLocations: {
      ...paneLocations,
      secondPaneLocation: destinationLocation,
    },
    destinationPane: 'second',
    splitViewHistoryState: {
      ...splitViewHistoryState,
      secondPaneTrail:
        pane === 'second'
          ? [
              ...splitViewHistoryState.secondPaneTrail,
              createPath(paneLocations.secondPaneLocation),
            ]
          : [],
    },
  });
};
