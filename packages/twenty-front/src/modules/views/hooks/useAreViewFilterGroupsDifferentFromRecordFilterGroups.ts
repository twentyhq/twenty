import { currentRecordFilterGroupsComponentState } from '@/object-record/record-filter-group/states/currentRecordFilterGroupsComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';
import { areViewFilterGroupsDifferentFromRecordFilterGroups } from '@/views/utils/areViewFilterGroupsDifferentFromRecordFilterGroups';
import { isDefined } from 'twenty-shared/utils';

export const useAreViewFilterGroupsDifferentFromRecordFilterGroups = () => {
  const { currentView } = useGetCurrentViewOnly();

  const currentRecordFilterGroups = useAtomComponentStateValue(
    currentRecordFilterGroupsComponentState,
  );

  const viewFilterGroupsAreDifferentFromRecordFilterGroups =
    isDefined(currentView) &&
    areViewFilterGroupsDifferentFromRecordFilterGroups({
      view: currentView,
      recordFilterGroups: currentRecordFilterGroups,
    });

  return {
    viewFilterGroupsAreDifferentFromRecordFilterGroups,
  };
};
