import { flattenedFieldMetadataItemsSelector } from '@/object-metadata/states/flattenedFieldMetadataItemsSelector';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { useGetCurrentViewSnapshot } from '@/views/hooks/useGetCurrentViewSnapshot';
import { mapViewFiltersToFilters } from '@/views/utils/mapViewFiltersToFilters';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

export const useApplyCurrentViewFiltersToCurrentRecordFilters = () => {
  const store = useStore();
  const { getCurrentViewSnapshot } = useGetCurrentViewSnapshot();
  const setCurrentRecordFilters = useSetAtomComponentState(
    currentRecordFiltersComponentState,
  );

  const applyCurrentViewFiltersToCurrentRecordFilters = useCallback(() => {
    const currentView = getCurrentViewSnapshot()?.currentView;

    if (isDefined(currentView)) {
      setCurrentRecordFilters(
        mapViewFiltersToFilters(
          currentView.viewFilters,
          store.get(flattenedFieldMetadataItemsSelector.atom),
        ),
      );
    }
  }, [getCurrentViewSnapshot, setCurrentRecordFilters, store]);

  return {
    applyCurrentViewFiltersToCurrentRecordFilters,
  };
};
