import { type Store } from 'jotai/vanilla/store';
import { isDefined } from 'twenty-shared/utils';

import { getOpenRecordIndexViewId } from '@/views/utils/getOpenRecordIndexViewId';
import { viewFiltersAndSortsToRestoreState } from '@/views/view-draft/states/viewFiltersAndSortsToRestoreState';
import { viewListDraftState } from '@/views/view-draft/states/viewListDraftState';

export const requestFiltersAndSortsRestoration = (store: Store) => {
  const { createdViewIds, initialViewId, initialFiltersAndSorts } = store.get(
    viewListDraftState.atom,
  );
  const openViewId = getOpenRecordIndexViewId(store);

  if (!isDefined(openViewId)) {
    return;
  }

  const viewId =
    isDefined(initialViewId) && createdViewIds.includes(openViewId)
      ? initialViewId
      : openViewId;

  store.set(viewFiltersAndSortsToRestoreState.atom, {
    viewId,
    filtersAndSorts:
      viewId === initialViewId ? initialFiltersAndSorts : undefined,
  });
};
