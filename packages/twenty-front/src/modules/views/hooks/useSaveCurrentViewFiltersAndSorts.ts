import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { isStandaloneRecordFilterEmpty } from '@/object-record/record-filter/utils/isStandaloneRecordFilterEmpty';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useCanPersistViewChanges } from '@/views/hooks/useCanPersistViewChanges';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';
import { usePersistViewFiltersAndSorts } from '@/views/hooks/usePersistViewFiltersAndSorts';
import { getViewFiltersAndSortsFromRecordIndex } from '@/views/utils/getViewFiltersAndSortsFromRecordIndex';

export const useSaveCurrentViewFiltersAndSorts = () => {
  const store = useStore();
  const { recordIndexId } = useRecordIndexContextOrThrow();
  const { currentView } = useGetCurrentViewOnly();
  const { canPersistChanges } = useCanPersistViewChanges();
  const { persistViewFiltersAndSorts } = usePersistViewFiltersAndSorts();

  const saveCurrentViewFilterAndSorts = useCallback(async () => {
    if (!canPersistChanges || !isDefined(currentView)) {
      return;
    }

    const recordFiltersAtom = currentRecordFiltersComponentState.atomFamily({
      instanceId: recordIndexId,
    });
    const emptyRecordFilters = store
      .get(recordFiltersAtom)
      .filter(isStandaloneRecordFilterEmpty);
    const filtersAndSorts = getViewFiltersAndSortsFromRecordIndex({
      store,
      recordIndexId,
      viewId: currentView.id,
    });

    if (
      !(await persistViewFiltersAndSorts({
        view: currentView,
        filtersAndSorts,
      }))
    ) {
      return;
    }

    store.set(recordFiltersAtom, (recordFilters) =>
      recordFilters.filter(
        (recordFilter) => !emptyRecordFilters.includes(recordFilter),
      ),
    );
  }, [
    canPersistChanges,
    currentView,
    persistViewFiltersAndSorts,
    recordIndexId,
    store,
  ]);

  return {
    saveCurrentViewFilterAndSorts,
  };
};
