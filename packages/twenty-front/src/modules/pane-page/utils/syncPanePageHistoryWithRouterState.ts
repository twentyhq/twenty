import { type useStore } from 'jotai';
import { type RouterState } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { contextStoreEntryIdByInstanceIdFamilyState } from '@/context-store/states/contextStoreEntryIdByInstanceIdFamilyState';
import { setRouteContextStoreValues } from '@/context-store/utils/setRouteContextStoreValues';
import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { pendingPanePageNavigationState } from '@/pane-page/states/pendingPanePageNavigationState';
import { getCurrentPanePageHistoryEntry } from '@/pane-page/utils/getCurrentPanePageHistoryEntry';
import { getPanePageHistoryAfterLocationChange } from '@/pane-page/utils/getPanePageHistoryAfterLocationChange';
import { getPanePageIdsForLocation } from '@/pane-page/utils/getPanePageIdsForLocation';
import { getPanePagePointers } from '@/pane-page/utils/getPanePagePointers';

export const syncPanePageHistoryWithRouterState = ({
  store,
  routerState: { location, historyAction, matches },
}: {
  store: ReturnType<typeof useStore>;
  routerState: Pick<RouterState, 'location' | 'historyAction' | 'matches'>;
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

  // TODO(bosiraphael): fill the second pane page's store too once split view is mounted
  setRouteContextStoreValues({
    store,
    contextStoreInstanceId: nextPanePageHistoryEntry.panePageIds.first,
    location,
    routeParams: matches.at(-1)?.params,
  });

  const panePagePointers = getPanePagePointers({
    panePageIds: nextPanePageHistoryEntry.panePageIds,
    focusedPanePosition: store.get(focusedPanePositionState.atom),
  });

  Object.entries(panePagePointers).forEach(
    ([panePagePointerName, panePageId]) =>
      store.set(
        contextStoreEntryIdByInstanceIdFamilyState.atomFamily(
          panePagePointerName,
        ),
        panePageId,
      ),
  );
};
