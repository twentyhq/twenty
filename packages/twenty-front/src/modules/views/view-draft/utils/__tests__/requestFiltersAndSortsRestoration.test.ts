import { createStore } from 'jotai';
import { ContextStorePageType } from 'twenty-shared/types';

import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { contextStoreCurrentPageTypeComponentState } from '@/context-store/states/contextStoreCurrentPageTypeComponentState';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { EMPTY_VIEW_LIST_DRAFT } from '@/views/view-draft/constants/EmptyViewListDraft';
import { viewFiltersAndSortsToRestoreState } from '@/views/view-draft/states/viewFiltersAndSortsToRestoreState';
import { viewListDraftState } from '@/views/view-draft/states/viewListDraftState';
import { requestFiltersAndSortsRestoration } from '@/views/view-draft/utils/requestFiltersAndSortsRestoration';

const INITIAL_FILTERS_AND_SORTS = {
  viewFilters: [],
  viewFilterGroups: [],
  viewSorts: [],
  anyFieldFilterValue: 'typed before entering',
};

const cancelOn = ({
  openViewId,
  pageType = ContextStorePageType.Index,
}: {
  openViewId: string;
  pageType?: ContextStorePageType;
}) => {
  const store = createStore();
  const instance = { instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID };

  store.set(
    contextStoreCurrentPageTypeComponentState.atomFamily(instance),
    pageType,
  );
  store.set(
    contextStoreCurrentViewIdComponentState.atomFamily(instance),
    openViewId,
  );
  store.set(viewListDraftState.atom, {
    ...EMPTY_VIEW_LIST_DRAFT,
    createdViewIds: ['created'],
    initialViewId: 'initial',
    initialFiltersAndSorts: INITIAL_FILTERS_AND_SORTS,
  });

  requestFiltersAndSortsRestoration(store);

  return store.get(viewFiltersAndSortsToRestoreState.atom);
};

describe('requestFiltersAndSortsRestoration', () => {
  it('brings back the unsaved filters of the view the mode started on', () => {
    expect(cancelOn({ openViewId: 'initial' })).toEqual({
      viewId: 'initial',
      filtersAndSorts: INITIAL_FILTERS_AND_SORTS,
    });
  });

  it('brings them back too when Cancel removes the open view', () => {
    expect(cancelOn({ openViewId: 'created' })).toEqual({
      viewId: 'initial',
      filtersAndSorts: INITIAL_FILTERS_AND_SORTS,
    });
  });

  it('goes back to the saved filters on a view opened in the mode', () => {
    expect(cancelOn({ openViewId: 'other' })).toEqual({
      viewId: 'other',
      filtersAndSorts: undefined,
    });
  });

  it('restores nothing outside a list', () => {
    expect(
      cancelOn({
        openViewId: 'initial',
        pageType: ContextStorePageType.Record,
      }),
    ).toBeNull();
  });
});
