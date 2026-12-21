import { createStore } from 'jotai';
import { AppPath } from 'twenty-shared/types';

import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { createPaneContextValue } from '@/pane-page/utils/createPaneContextValue';

const routeObjects = [
  { path: AppPath.RecordIndexPage },
  { path: AppPath.RecordShowPage },
];

const createSecondPaneContextValue = ({
  panePageId,
  search = '',
}: { panePageId?: string; search?: string } = {}) => {
  const store = createStore();
  const parentAppNavigator = { push: jest.fn(), replace: jest.fn() };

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
    panePosition: 'second',
    panePageId,
    parentAppNavigator,
  });

  return { pane, parentAppNavigator };
};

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

  it('skips its pane navigation once another page took its pane', () => {
    const { pane, parentAppNavigator } = createSecondPaneContextValue({
      panePageId: 'replaced-record-page-id',
    });

    pane.closeSecondPane();

    expect(parentAppNavigator.push).not.toHaveBeenCalled();

    pane.openInSamePane({ to: '/object/company/globex' });

    expect(parentAppNavigator.push).toHaveBeenCalledWith(
      '/object/company/globex',
      undefined,
      undefined,
    );
  });

  it('gives its own location, without the other pane', () => {
    const { pane } = createSecondPaneContextValue({
      search:
        '?viewId=companies-view-id&split.query.viewId=acme-view-id&split.urlFragment=notes',
    });

    expect(pane.getLocation()).toMatchObject({
      pathname: '/object/company/acme',
      search: '?viewId=acme-view-id',
      hash: '#notes',
    });
  });

  it('opens a page outside the split view', () => {
    const { pane, parentAppNavigator } = createSecondPaneContextValue();

    pane.openOutsideSplitView('/objects/people');

    expect(parentAppNavigator.push).toHaveBeenCalledWith('/objects/people');
  });

  it('expands to a full page that remembers its split view', () => {
    const { pane, parentAppNavigator } = createSecondPaneContextValue();

    pane.expandToFullPage();

    expect(parentAppNavigator.push).toHaveBeenCalledWith(
      '/object/company/acme',
      {
        splitViewPathToRestore:
          '/objects/companies/split/object/company/acme',
      },
    );
  });
});
