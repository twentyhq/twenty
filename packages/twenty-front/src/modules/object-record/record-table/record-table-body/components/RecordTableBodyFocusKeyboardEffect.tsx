import { useRecordTableRowFocusHotkeys } from '@/object-record/record-table/hooks/useRecordTableRowFocusHotkeys';
import { recordIndexFocusIdComponentSelector } from '@/object-record/record-index/states/selectors/recordIndexFocusIdComponentSelector';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';

export const RecordTableBodyFocusKeyboardEffect = () => {
  const recordIndexFocusId = useAtomComponentSelectorValue(
    recordIndexFocusIdComponentSelector,
  );

  useRecordTableRowFocusHotkeys({
    focusId: recordIndexFocusId,
  });

  return null;
};
