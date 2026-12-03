import { type useStore } from 'jotai';
import { type RouterState } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { setRouteContextStoreValues } from '@/context-store/utils/setRouteContextStoreValues';
import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { preparedPanePageNavigationState } from '@/pane-page/states/preparedPanePageNavigationState';
import { getCurrentPanePageHistoryEntry } from '@/pane-page/utils/getCurrentPanePageHistoryEntry';
import { getDestinationPanePageInstanceIds } from '@/pane-page/utils/getDestinationPanePageInstanceIds';
import { getPanePageHistoryAfterLocationChange } from '@/pane-page/utils/getPanePageHistoryAfterLocationChange';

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

  const preparedPanePageNavigation = store.get(
    preparedPanePageNavigationState.atom,
  );

  store.set(preparedPanePageNavigationState.atom, null);

  const panePageInstanceIds =
    preparedPanePageNavigation?.pathname === location.pathname
      ? preparedPanePageNavigation.panePageInstanceIds
      : getDestinationPanePageInstanceIds({
          currentPanePageHistoryEntry,
          destinationPathname: location.pathname,
          newPanePageInstanceId: v4(),
        });

  const nextPanePageHistory = getPanePageHistoryAfterLocationChange({
    panePageHistory,
    historyAction,
    panePageHistoryEntry: {
      locationKey: location.key,
      pathname: location.pathname,
      panePageInstanceIds,
    },
  });

  const nextPanePageHistoryEntry =
    getCurrentPanePageHistoryEntry(nextPanePageHistory);

  if (isDefined(nextPanePageHistoryEntry)) {
    setRouteContextStoreValues({
      store,
      contextStoreInstanceId:
        nextPanePageHistoryEntry.panePageInstanceIds.first,
      location,
      routeParams: matches.at(-1)?.params,
    });
  }

  store.set(panePageHistoryState.atom, nextPanePageHistory);
};
