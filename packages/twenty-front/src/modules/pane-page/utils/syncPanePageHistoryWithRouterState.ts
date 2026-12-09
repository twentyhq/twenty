import { type useStore } from 'jotai';
import { matchRoutes, type Path, type RouterState } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceRouteObject } from '@/app/routing/types/WorkspaceRouteObject';
import { parseSplitViewPaneLocationsFromPath } from '@/app/routing/split-view/utils/parseSplitViewPaneLocationsFromPath';
import { setRouteContextStoreValues } from '@/context-store/utils/setRouteContextStoreValues';
import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { pendingPanePageNavigationState } from '@/pane-page/states/pendingPanePageNavigationState';
import { getCurrentPanePageHistoryEntry } from '@/pane-page/utils/getCurrentPanePageHistoryEntry';
import { getPanePageHistoryAfterLocationChange } from '@/pane-page/utils/getPanePageHistoryAfterLocationChange';
import { getPanePageIdsForLocation } from '@/pane-page/utils/getPanePageIdsForLocation';
import { setPanePagePointers } from '@/pane-page/utils/setPanePagePointers';

export const syncPanePageHistoryWithRouterState = ({
  store,
  routeObjects,
  routerState: { location, historyAction },
}: {
  store: ReturnType<typeof useStore>;
  routeObjects: WorkspaceRouteObject[];
  routerState: Pick<RouterState, 'location' | 'historyAction'>;
}) => {
  const panePageHistory = store.get(panePageHistoryState.atom);
  const currentPanePageHistoryEntry =
    getCurrentPanePageHistoryEntry(panePageHistory);

  if (currentPanePageHistoryEntry?.locationKey === location.key) {
    return;
  }

  const pendingPanePageNavigation = store.get(
    pendingPanePageNavigationState.atom,
  );

  store.set(pendingPanePageNavigationState.atom, null);

  const panePageIds = getPanePageIdsForLocation({
    pendingPanePageNavigation,
    currentPanePageHistoryEntry,
    pathname: location.pathname,
  });

  const nextPanePageHistory = getPanePageHistoryAfterLocationChange({
    panePageHistory,
    historyAction,
    panePageHistoryEntry: {
      locationKey: location.key,
      pathname: location.pathname,
      search: location.search,
      hash: location.hash,
      panePageIds,
    },
  });

  const nextPanePageHistoryEntry =
    getCurrentPanePageHistoryEntry(nextPanePageHistory);

  store.set(panePageHistoryState.atom, nextPanePageHistory);

  if (!isDefined(nextPanePageHistoryEntry)) {
    return;
  }

  const { panePageIds: nextPanePageIds } = nextPanePageHistoryEntry;
  const splitViewPaneLocations = parseSplitViewPaneLocationsFromPath(location);

  const setPanePageRouteContextStoreValues = ({
    panePageId,
    paneLocation,
  }: {
    panePageId: string;
    paneLocation: Path;
  }) =>
    setRouteContextStoreValues({
      store,
      contextStoreInstanceId: panePageId,
      location: paneLocation,
      routeParams: matchRoutes(routeObjects, paneLocation)?.at(-1)?.params,
    });

  if (isDefined(splitViewPaneLocations) && isDefined(nextPanePageIds.second)) {
    setPanePageRouteContextStoreValues({
      panePageId: nextPanePageIds.first,
      paneLocation: splitViewPaneLocations.firstPaneLocation,
    });
    setPanePageRouteContextStoreValues({
      panePageId: nextPanePageIds.second,
      paneLocation: splitViewPaneLocations.secondPaneLocation,
    });
  } else {
    setPanePageRouteContextStoreValues({
      panePageId: nextPanePageIds.first,
      paneLocation: location,
    });
    store.set(focusedPanePositionState.atom, 'first');
  }

  setPanePagePointers({
    store,
    panePageIds: nextPanePageIds,
  });
};
