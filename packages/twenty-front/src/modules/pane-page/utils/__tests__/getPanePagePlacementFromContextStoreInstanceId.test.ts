import { createStore } from 'jotai';

import { contextStoreEntryIdByInstanceIdFamilyState } from '@/context-store/states/contextStoreEntryIdByInstanceIdFamilyState';
import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { getPanePagePlacementFromContextStoreInstanceId } from '@/pane-page/utils/getPanePagePlacementFromContextStoreInstanceId';

const createSplitViewStore = () => {
  const store = createStore();

  store.set(panePageHistoryState.atom, {
    entries: [
      {
        locationKey: 'split-view',
        pathname: '/objects/companies/split/object/company/acme',
        search: '',
        hash: '',
        panePageIds: { first: 'list-page-id', second: 'record-page-id' },
      },
    ],
    currentEntryIndex: 0,
  });
  store.set(
    contextStoreEntryIdByInstanceIdFamilyState.atomFamily('main'),
    'record-page-id',
  );

  return store;
};

describe('getPanePagePlacementFromContextStoreInstanceId', () => {
  it('returns the pane page a pointer resolves to, with its pane', () => {
    expect(
      getPanePagePlacementFromContextStoreInstanceId({
        store: createSplitViewStore(),
        contextStoreInstanceId: 'main',
      }),
    ).toEqual({ panePageId: 'record-page-id', panePosition: 'second' });
  });

  it('returns the pane of a pane page id', () => {
    expect(
      getPanePagePlacementFromContextStoreInstanceId({
        store: createSplitViewStore(),
        contextStoreInstanceId: 'list-page-id',
      }),
    ).toEqual({ panePageId: 'list-page-id', panePosition: 'first' });
  });

  it('returns null for an instance id outside the panes', () => {
    expect(
      getPanePagePlacementFromContextStoreInstanceId({
        store: createSplitViewStore(),
        contextStoreInstanceId: 'side-panel-page-instance-id',
      }),
    ).toBeNull();
  });
});
