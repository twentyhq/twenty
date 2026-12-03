import { createStore } from 'jotai';
import { NavigationType } from 'react-router-dom';
import { ContextStorePageType } from 'twenty-shared/types';

import { contextStoreCurrentPageTypeComponentState } from '@/context-store/states/contextStoreCurrentPageTypeComponentState';
import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { INITIAL_PANE_PAGE_INSTANCE_ID } from '@/pane-page/constants/InitialPanePageInstanceId';
import { panePagePointersSelector } from '@/pane-page/states/selectors/panePagePointersSelector';
import { assignPanePageInstanceIdsToNavigation } from '@/pane-page/utils/assignPanePageInstanceIdsToNavigation';
import { syncPanePageHistoryWithRouterState } from '@/pane-page/utils/syncPanePageHistoryWithRouterState';

const buildRouterState = ({
  locationKey,
  pathname,
  historyAction,
}: {
  locationKey: string;
  pathname: string;
  historyAction: NavigationType;
}) => ({
  historyAction,
  location: { key: locationKey, pathname, search: '', hash: '', state: null },
  matches: [],
});

const listRouterState = buildRouterState({
  locationKey: 'location-1',
  pathname: '/objects/people',
  historyAction: NavigationType.Pop,
});

describe('syncPanePageHistoryWithRouterState', () => {
  it('should bind a pushed entry to the assigned page and find pages again on back', () => {
    const store = createStore();

    syncPanePageHistoryWithRouterState({ store, routerState: listRouterState });

    expect(store.get(panePagePointersSelector.atom).main).toBe(
      INITIAL_PANE_PAGE_INSTANCE_ID,
    );

    const recordPanePageInstanceId = assignPanePageInstanceIdsToNavigation({
      store,
      to: '/object/person/1',
    });

    syncPanePageHistoryWithRouterState({
      store,
      routerState: buildRouterState({
        locationKey: 'location-2',
        pathname: '/object/person/1',
        historyAction: NavigationType.Push,
      }),
    });

    expect(recordPanePageInstanceId).not.toBe(INITIAL_PANE_PAGE_INSTANCE_ID);
    expect(store.get(panePagePointersSelector.atom)).toEqual({
      first: recordPanePageInstanceId,
      second: null,
      main: recordPanePageInstanceId,
    });

    syncPanePageHistoryWithRouterState({ store, routerState: listRouterState });

    expect(store.get(panePagePointersSelector.atom).main).toBe(
      INITIAL_PANE_PAGE_INSTANCE_ID,
    );
  });

  it('should keep the page when only the search or hash changes', () => {
    const store = createStore();

    syncPanePageHistoryWithRouterState({ store, routerState: listRouterState });

    expect(
      assignPanePageInstanceIdsToNavigation({ store, to: '?viewId=view-1' }),
    ).toBe(INITIAL_PANE_PAGE_INSTANCE_ID);
  });

  it('should ignore an assigned page when the router lands on another pathname', () => {
    const store = createStore();

    syncPanePageHistoryWithRouterState({ store, routerState: listRouterState });

    const assignedPanePageInstanceId = assignPanePageInstanceIdsToNavigation({
      store,
      to: '/object/person/1',
    });

    syncPanePageHistoryWithRouterState({
      store,
      routerState: buildRouterState({
        locationKey: 'location-2',
        pathname: '/not-found',
        historyAction: NavigationType.Push,
      }),
    });

    const { main } = store.get(panePagePointersSelector.atom);

    expect(main).not.toBe(assignedPanePageInstanceId);
    expect(main).not.toBe(INITIAL_PANE_PAGE_INSTANCE_ID);
  });

  it('should fill the destination page context store before the pointers move to it', () => {
    const store = createStore();

    store.set(metadataStoreState.atomFamily('views'), {
      current: [],
      draft: [],
      status: 'up-to-date',
    });

    syncPanePageHistoryWithRouterState({ store, routerState: listRouterState });

    const pageTypesSeenWhenPointersMoved: (ContextStorePageType | null)[] = [];

    store.sub(panePagePointersSelector.atom, () => {
      pageTypesSeenWhenPointersMoved.push(
        store.get(
          contextStoreCurrentPageTypeComponentState.atomFamily({
            instanceId: store.get(panePagePointersSelector.atom).main,
          }),
        ),
      );
    });

    syncPanePageHistoryWithRouterState({
      store,
      routerState: buildRouterState({
        locationKey: 'location-2',
        pathname: '/settings/profile',
        historyAction: NavigationType.Push,
      }),
    });

    expect(pageTypesSeenWhenPointersMoved).toEqual([
      ContextStorePageType.Settings,
    ]);
  });
});
