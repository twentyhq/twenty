import { type useStore } from 'jotai';
import { NavigationType, type RouterState } from 'react-router-dom';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type PaneRoute } from '@/app/routing/split-view/types/PaneRoute';
import { resolvePaneRoutes } from '@/app/routing/split-view/utils/resolvePaneRoutes';
import { type WorkspaceRouteObject } from '@/app/routing/types/WorkspaceRouteObject';
import { setRouteContextStoreValues } from '@/context-store/utils/setRouteContextStoreValues';
import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { pendingPanePageNavigationState } from '@/pane-page/states/pendingPanePageNavigationState';
import { pendingSecondPaneFocusPathnameState } from '@/pane-page/states/pendingSecondPaneFocusPathnameState';
import { getCurrentPanePageHistoryEntry } from '@/pane-page/utils/getCurrentPanePageHistoryEntry';
import { getPanePageHistoryAfterLocationChange } from '@/pane-page/utils/getPanePageHistoryAfterLocationChange';
import { getPanePageIdsForLocation } from '@/pane-page/utils/getPanePageIdsForLocation';
import { getReleasedPanePageIds } from '@/pane-page/utils/getReleasedPanePageIds';
import { isPanePageScopedId } from '@/pane-page/utils/isPanePageScopedId';
import { setPanePagePointers } from '@/pane-page/utils/setPanePagePointers';
import { releaseComponentStatesByCacheKey } from '@/ui/utilities/state/component-state/utils/releaseComponentStatesByCacheKey';

export const syncPanePageHistoryWithRouterState = ({
  store,
  routeObjects,
  canDisplaySplitView,
  routerState: { location, historyAction },
}: {
  store: ReturnType<typeof useStore>;
  routeObjects: WorkspaceRouteObject[];
  canDisplaySplitView: boolean;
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

  const pendingSecondPaneFocusPathname = store.get(
    pendingSecondPaneFocusPathnameState.atom,
  );

  store.set(pendingPanePageNavigationState.atom, null);
  store.set(pendingSecondPaneFocusPathnameState.atom, null);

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

  const releasedPanePageIds = getReleasedPanePageIds({
    previousPanePageHistory: panePageHistory,
    panePageHistory: nextPanePageHistory,
  });

  if (isNonEmptyArray(releasedPanePageIds)) {
    releaseComponentStatesByCacheKey((cacheKey) =>
      releasedPanePageIds.some((panePageId) =>
        isPanePageScopedId({ id: cacheKey, panePageId }),
      ),
    );
  }

  if (!isDefined(nextPanePageHistoryEntry)) {
    return;
  }

  const { panePageIds: nextPanePageIds } = nextPanePageHistoryEntry;
  const paneRoutes = resolvePaneRoutes({
    routeObjects,
    location,
    canDisplaySplitView,
  });

  const setPanePageRouteContextStoreValues = ({
    panePageId,
    paneRoute,
  }: {
    panePageId: string;
    paneRoute: PaneRoute;
  }) =>
    setRouteContextStoreValues({
      store,
      contextStoreInstanceId: panePageId,
      location: paneRoute.location,
      routePath: paneRoute.routePath,
      routeParams: paneRoute.params,
    });

  if (paneRoutes.type !== 'redirect') {
    setPanePageRouteContextStoreValues({
      panePageId: nextPanePageIds.first,
      paneRoute: paneRoutes.first,
    });
  }

  if (paneRoutes.type === 'split' && isDefined(nextPanePageIds.second)) {
    setPanePageRouteContextStoreValues({
      panePageId: nextPanePageIds.second,
      paneRoute: paneRoutes.second,
    });
  }

  if (paneRoutes.type === 'single') {
    store.set(focusedPanePositionState.atom, 'first');
  }

  const isPendingSecondPaneFocusLanding =
    paneRoutes.type === 'split' &&
    historyAction !== NavigationType.Pop &&
    pendingSecondPaneFocusPathname === location.pathname;

  if (isPendingSecondPaneFocusLanding) {
    store.set(focusedPanePositionState.atom, 'second');
  }

  setPanePagePointers({
    store,
    panePageIds: nextPanePageIds,
  });
};
