import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';
import { areViewFiltersDifferentFromRecordFilters } from '@/views/utils/areViewFiltersDifferentFromRecordFilters';
import { useMemo } from 'react';

export const useAreViewFiltersDifferentFromRecordFilters = () => {
  const { currentView } = useGetCurrentViewOnly();
  const currentRecordFilters = useAtomComponentStateValue(
    currentRecordFiltersComponentState,
  );

  const viewFiltersAreDifferentFromRecordFilters = useMemo(
    () =>
      areViewFiltersDifferentFromRecordFilters({
        viewFilters: currentView?.viewFilters ?? [],
        recordFilters: currentRecordFilters,
      }),
    [currentRecordFilters, currentView],
  );

  return { viewFiltersAreDifferentFromRecordFilters };
};
