import { createStore } from 'jotai';
import { type Location, NavigationType, parsePath } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';

import { contextStoreEntryIdByInstanceIdFamilyState } from '@/context-store/states/contextStoreEntryIdByInstanceIdFamilyState';
import { setRouteContextStoreValues } from '@/context-store/utils/setRouteContextStoreValues';
import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { setFocusedPanePosition } from '@/pane-page/utils/setFocusedPanePosition';
import { syncPanePageHistoryWithRouterState } from '@/pane-page/utils/syncPanePageHistoryWithRouterState';

jest.mock('@/context-store/utils/setRouteContextStoreValues', () => ({
  setRouteContextStoreValues: jest.fn(),
}));

const routeObjects = [
  { path: AppPath.RecordIndexPage },
  { path: AppPath.RecordShowPage },
];

const SPLIT_VIEW_PATH =
  '/objects/people/split/object/person/1?viewId=view-1&split.query.tab=notes';

const syncWithPath = ({
  store,
  path,
}: {
  store: ReturnType<typeof createStore>;
  path: string;
}) => {
  const location: Location = {
    pathname: '/',
    search: '',
    hash: '',
    ...parsePath(path),
    state: null,
    key: path,
  };

  syncPanePageHistoryWithRouterState({
    store,
    routeObjects,
    routerState: { location, historyAction: NavigationType.Push },
  });
};

const getContextStoreEntryId = ({
  store,
  contextStoreInstanceId,
}: {
  store: ReturnType<typeof createStore>;
  contextStoreInstanceId: string;
}) =>
  store.get(
    contextStoreEntryIdByInstanceIdFamilyState.atomFamily(
      contextStoreInstanceId,
    ),
  );

describe('syncPanePageHistoryWithRouterState', () => {
  it('gives each split view pane its own page, filled from its own part of the location', () => {
    const store = createStore();

    syncWithPath({ store, path: SPLIT_VIEW_PATH });

    const firstPanePageId = getContextStoreEntryId({
      store,
      contextStoreInstanceId: 'first',
    });
    const secondPanePageId = getContextStoreEntryId({
      store,
      contextStoreInstanceId: 'second',
    });

    expect(secondPanePageId).not.toBeNull();
    expect(secondPanePageId).not.toBe(firstPanePageId);
    expect(
      getContextStoreEntryId({ store, contextStoreInstanceId: 'main' }),
    ).toBe(firstPanePageId);
    expect(setRouteContextStoreValues).toHaveBeenCalledWith(
      expect.objectContaining({
        contextStoreInstanceId: firstPanePageId,
        location: expect.objectContaining({
          pathname: '/objects/people',
          search: '?viewId=view-1',
        }),
        routeParams: { objectNamePlural: 'people' },
      }),
    );
    expect(setRouteContextStoreValues).toHaveBeenCalledWith(
      expect.objectContaining({
        contextStoreInstanceId: secondPanePageId,
        location: expect.objectContaining({
          pathname: '/object/person/1',
          search: '?tab=notes',
        }),
        routeParams: { objectNameSingular: 'person', objectRecordId: '1' },
      }),
    );
  });

  it('points main to the focused pane until the second pane closes', () => {
    const store = createStore();

    syncWithPath({ store, path: SPLIT_VIEW_PATH });
    setFocusedPanePosition({ store, panePosition: 'second' });

    expect(
      getContextStoreEntryId({ store, contextStoreInstanceId: 'main' }),
    ).toBe(getContextStoreEntryId({ store, contextStoreInstanceId: 'second' }));

    syncWithPath({ store, path: '/objects/people' });

    expect(setRouteContextStoreValues).toHaveBeenLastCalledWith(
      expect.objectContaining({
        routeParams: { objectNamePlural: 'people' },
      }),
    );
    expect(store.get(focusedPanePositionState.atom)).toBe('first');
    expect(
      getContextStoreEntryId({ store, contextStoreInstanceId: 'second' }),
    ).toBeNull();
    expect(
      getContextStoreEntryId({ store, contextStoreInstanceId: 'main' }),
    ).toBe(getContextStoreEntryId({ store, contextStoreInstanceId: 'first' }));
  });
});
