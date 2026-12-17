import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { useCurrentViewAtom } from '@/views/hooks/useCurrentViewAtom';
import { useMapViewFiltersToFilters } from '@/views/hooks/useMapViewFiltersToFilters';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

export const useApplyCurrentViewFiltersToCurrentRecordFilters = () => {
  const store = useStore();
  const currentViewAtom = useCurrentViewAtom();
  const setCurrentRecordFilters = useSetAtomComponentState(
    currentRecordFiltersComponentState,
  );

  const { mapViewFiltersToRecordFilters } = useMapViewFiltersToFilters();

  const applyCurrentViewFiltersToCurrentRecordFilters = useCallback(() => {
    const currentView = store.get(currentViewAtom)?.currentView;

    if (isDefined(currentView)) {
      setCurrentRecordFilters(
        mapViewFiltersToRecordFilters(currentView.viewFilters),
      );
    }
  }, [
    currentViewAtom,
    mapViewFiltersToRecordFilters,
    setCurrentRecordFilters,
    store,
  ]);

  return {
    applyCurrentViewFiltersToCurrentRecordFilters,
  };
};
