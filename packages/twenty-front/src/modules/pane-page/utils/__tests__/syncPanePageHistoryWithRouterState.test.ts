import { createStore } from 'jotai';
import { type Location, NavigationType, parsePath } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';

import { contextStoreEntryIdByInstanceIdFamilyState } from '@/context-store/states/contextStoreEntryIdByInstanceIdFamilyState';
import { setRouteContextStoreValues } from '@/context-store/utils/setRouteContextStoreValues';
import { getRecordIndexIdFromObjectNamePluralAndViewId } from '@/object-record/utils/getRecordIndexIdFromObjectNamePluralAndViewId';
import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { pendingSecondPaneFocusPathnameState } from '@/pane-page/states/pendingSecondPaneFocusPathnameState';
import { getPanePageScopedId } from '@/pane-page/utils/getPanePageScopedId';
import { setFocusedPanePosition } from '@/pane-page/utils/setFocusedPanePosition';
import { syncPanePageHistoryWithRouterState } from '@/pane-page/utils/syncPanePageHistoryWithRouterState';
import { createAtomComponentState } from '@/ui/utilities/state/jotai/utils/createAtomComponentState';

jest.mock('@/context-store/utils/setRouteContextStoreValues', () => ({
  setRouteContextStoreValues: jest.fn(),
}));

const routeObjects = [
  { path: AppPath.RecordIndexPage },
  { path: AppPath.RecordShowPage },
];

const SPLIT_VIEW_PATHNAME = '/objects/people/split/object/person/1';
const SPLIT_VIEW_PATH = `${SPLIT_VIEW_PATHNAME}?viewId=view-1&split.query.tab=notes`;

const syncWithPath = ({
  store,
  path,
  canDisplaySplitView = true,
  historyAction = NavigationType.Push,
}: {
  store: ReturnType<typeof createStore>;
  path: string;
  canDisplaySplitView?: boolean;
  historyAction?: NavigationType;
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
    canDisplaySplitView,
    routerState: { location, historyAction },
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
        routePath: AppPath.RecordIndexPage,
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
        routePath: AppPath.RecordShowPage,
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

  it('focuses the second pane once the split view a navigation asked to focus lands', () => {
    const store = createStore();

    store.set(pendingSecondPaneFocusPathnameState.atom, SPLIT_VIEW_PATHNAME);
    syncWithPath({ store, path: SPLIT_VIEW_PATH });

    expect(store.get(focusedPanePositionState.atom)).toBe('second');
    expect(
      getContextStoreEntryId({ store, contextStoreInstanceId: 'main' }),
    ).toBe(getContextStoreEntryId({ store, contextStoreInstanceId: 'second' }));
    expect(store.get(pendingSecondPaneFocusPathnameState.atom)).toBeNull();
  });

  it('keeps the focused pane when another split view lands or the browser goes back', () => {
    const store = createStore();

    store.set(pendingSecondPaneFocusPathnameState.atom, SPLIT_VIEW_PATHNAME);
    syncWithPath({
      store,
      path: '/objects/people/split/object/person/2',
    });

    expect(store.get(focusedPanePositionState.atom)).toBe('first');

    store.set(pendingSecondPaneFocusPathnameState.atom, SPLIT_VIEW_PATHNAME);
    syncWithPath({
      store,
      path: SPLIT_VIEW_PATH,
      historyAction: NavigationType.Pop,
    });

    expect(store.get(focusedPanePositionState.atom)).toBe('first');
  });

  it('fills no page of a split URL that is redirected', () => {
    const store = createStore();

    jest.mocked(setRouteContextStoreValues).mockClear();
    syncWithPath({ store, path: SPLIT_VIEW_PATH, canDisplaySplitView: false });

    expect(setRouteContextStoreValues).not.toHaveBeenCalled();
  });

  it('releases the state of a page once Forward can no longer reach it', () => {
    const store = createStore();
    const listComponentState = createAtomComponentState({
      key: 'syncPanePageHistoryTestListComponentState',
      defaultValue: false,
      componentInstanceContext: null,
    });

    syncWithPath({ store, path: '/objects/people' });
    syncWithPath({ store, path: '/objects/companies' });

    const companiesListInstanceId = getPanePageScopedId({
      id: getRecordIndexIdFromObjectNamePluralAndViewId('companies', 'view-id'),
      panePageId: getContextStoreEntryId({
        store,
        contextStoreInstanceId: 'first',
      }),
    });

    store.set(
      listComponentState.atomFamily({ instanceId: companiesListInstanceId }),
      true,
    );

    syncWithPath({ store, path: '/objects/people' });

    expect(
      store.get(
        listComponentState.atomFamily({ instanceId: companiesListInstanceId }),
      ),
    ).toBe(true);

    syncWithPath({ store, path: '/objects/tasks' });

    expect(
      store.get(
        listComponentState.atomFamily({ instanceId: companiesListInstanceId }),
      ),
    ).toBe(false);
  });
});
