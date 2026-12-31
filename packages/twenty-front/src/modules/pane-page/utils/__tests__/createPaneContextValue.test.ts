import { createStore } from 'jotai';
import { AppPath } from 'twenty-shared/types';

import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { pendingSecondPaneFocusPathnameState } from '@/pane-page/states/pendingSecondPaneFocusPathnameState';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { createPaneContextValue } from '@/pane-page/utils/createPaneContextValue';

const routeObjects = [
  { path: AppPath.RecordIndexPage },
  { path: AppPath.RecordShowPage },
];

const createPaneContextValueInSplitView = ({
  panePosition,
  panePageId,
  search = '',
}: {
  panePosition: PanePosition;
  panePageId?: string;
  search?: string;
}) => {
  const store = createStore();
  const parentAppNavigator = { push: jest.fn(), replace: jest.fn() };
  const returnToSplitViewOrigin = jest.fn();

  store.set(panePageHistoryState.atom, {
    entries: [
      {
        locationKey: 'split-view',
        pathname: '/objects/companies/split/object/company/acme',
        search,
        hash: '',
        panePageIds: { first: 'list-page-id', second: 'record-page-id' },
      },
    ],
    currentEntryIndex: 0,
  });

  const pane = createPaneContextValue({
    store,
    routeObjects,
    panePosition,
    panePageId,
    parentAppNavigator,
    returnToSplitViewOrigin,
  });

  return { store, pane, parentAppNavigator, returnToSplitViewOrigin };
};

const createSecondPaneContextValue = (
  options: { panePageId?: string; search?: string } = {},
) => createPaneContextValueInSplitView({ panePosition: 'second', ...options });

describe('createPaneContextValue', () => {
  it('opens a page in its own pane and keeps the other pane', () => {
    const { pane, parentAppNavigator } = createSecondPaneContextValue();

    pane.openInSamePane({ to: '/object/company/globex' });

    expect(parentAppNavigator.push).toHaveBeenCalledWith(
      '/objects/companies/split/object/company/globex',
      undefined,
      undefined,
    );
  });

  it('asks to focus the second pane only when a first pane navigation lands there', () => {
    const { store, pane } = createPaneContextValueInSplitView({
      panePosition: 'first',
    });

    pane.openInSamePane({ to: '/objects/people' });

    expect(store.get(pendingSecondPaneFocusPathnameState.atom)).toBeNull();

    pane.openInSecondPane({ to: '/object/company/globex' });

    expect(store.get(pendingSecondPaneFocusPathnameState.atom)).toBe(
      '/objects/companies/split/object/company/globex',
    );
  });

  it('replaces the page of its own pane and hands over the state', () => {
    const { pane, parentAppNavigator } = createSecondPaneContextValue();
    const options = { replace: true, state: { returnLocation: '/' } };

    pane.openInSamePane({ to: '/object/company/globex', options });

    expect(parentAppNavigator.push).not.toHaveBeenCalled();
    expect(parentAppNavigator.replace).toHaveBeenCalledWith(
      '/objects/companies/split/object/company/globex',
      options.state,
      options,
    );
  });

  it('skips its pane navigation once another page took its pane', () => {
    const { pane, parentAppNavigator, returnToSplitViewOrigin } =
      createSecondPaneContextValue({
        panePageId: 'replaced-record-page-id',
      });

    pane.closeSecondPane();

    expect(returnToSplitViewOrigin).not.toHaveBeenCalled();

    pane.openInSamePane({ to: '/object/company/globex' });

    expect(parentAppNavigator.push).toHaveBeenCalledWith(
      '/object/company/globex',
      undefined,
      undefined,
    );
  });

  it('returns its own location by default and the first pane location on request', () => {
    const { pane } = createSecondPaneContextValue({
      search:
        '?viewId=companies-view-id&split.query.viewId=acme-view-id&split.urlFragment=notes',
    });

    expect(pane.getLocation()).toMatchObject({
      pathname: '/object/company/acme',
      search: '?viewId=acme-view-id',
      hash: '#notes',
    });
    expect(pane.getLocation('first')).toEqual({
      pathname: '/objects/companies',
      search: '?viewId=companies-view-id',
      hash: '',
    });
  });

  it('opens a page outside the split view', () => {
    const { pane, parentAppNavigator } = createSecondPaneContextValue();

    const options = { state: { returnLocation: '/objects/companies' } };

    pane.openOutsideSplitView({ to: '/objects/people', options });

    expect(parentAppNavigator.push).toHaveBeenCalledWith(
      '/objects/people',
      options.state,
      options,
    );
  });

  it('opens its own page in full page', () => {
    const { pane, parentAppNavigator } = createSecondPaneContextValue({
      search: '?split.query.viewId=acme-view-id&split.urlFragment=notes',
    });

    pane.openInFullPage();

    expect(parentAppNavigator.push).toHaveBeenCalledWith(
      '/object/company/acme?viewId=acme-view-id#notes',
    );
  });
});
