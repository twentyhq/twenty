import { currentRecordSortsComponentState } from '@/object-record/record-sort/states/currentRecordSortsComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';
import { areViewSortsDifferentFromRecordSorts } from '@/views/utils/areViewSortsDifferentFromRecordSorts';
import { useMemo } from 'react';
import { isDefined } from 'twenty-shared/utils';

export const useAreViewSortsDifferentFromRecordSorts = () => {
  const { currentView } = useGetCurrentViewOnly();
  const currentRecordSorts = useAtomComponentStateValue(
    currentRecordSortsComponentState,
  );

  const viewSortsAreDifferentFromRecordSorts = useMemo(
    () =>
      isDefined(currentView) &&
      areViewSortsDifferentFromRecordSorts({
        viewSorts: currentView.viewSorts ?? [],
        recordSorts: currentRecordSorts,
      }),
    [currentRecordSorts, currentView],
  );

  return { viewSortsAreDifferentFromRecordSorts };
};
