import { anyFieldFilterValueComponentState } from '@/object-record/record-filter/states/anyFieldFilterValueComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';
import { isViewAnyFieldFilterDifferentFromAnyFieldFilter } from '@/views/utils/isViewAnyFieldFilterDifferentFromAnyFieldFilter';

export const useIsViewAnyFieldFilterDifferentFromCurrentAnyFieldFilter = () => {
  const { currentView } = useGetCurrentViewOnly();
  const anyFieldFilterValue = useAtomComponentStateValue(
    anyFieldFilterValueComponentState,
  );

  const viewAnyFieldFilterDifferentFromCurrentAnyFieldFilter =
    isViewAnyFieldFilterDifferentFromAnyFieldFilter({
      viewAnyFieldFilterValue: currentView?.anyFieldFilterValue,
      anyFieldFilterValue,
    });

  return { viewAnyFieldFilterDifferentFromCurrentAnyFieldFilter };
};
