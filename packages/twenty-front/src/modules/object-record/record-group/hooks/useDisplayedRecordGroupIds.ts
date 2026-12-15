import { activeRecordGroupTabIdComponentSelector } from '@/object-record/record-group/states/selectors/activeRecordGroupTabIdComponentSelector';
import { isRecordGroupTabsDisplayedComponentSelector } from '@/object-record/record-group/states/selectors/isRecordGroupTabsDisplayedComponentSelector';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';

export const useDisplayedRecordGroupIds = (recordGroupIds: string[]) => {
  const isRecordGroupTabsDisplayed = useAtomComponentSelectorValue(
    isRecordGroupTabsDisplayedComponentSelector,
  );
  const activeRecordGroupTabId = useAtomComponentSelectorValue(
    activeRecordGroupTabIdComponentSelector,
  );

  const displayedRecordGroupIds = isRecordGroupTabsDisplayed
    ? recordGroupIds.filter(
        (recordGroupId) => recordGroupId === activeRecordGroupTabId,
      )
    : recordGroupIds;

  return { displayedRecordGroupIds, isRecordGroupTabsDisplayed };
};
