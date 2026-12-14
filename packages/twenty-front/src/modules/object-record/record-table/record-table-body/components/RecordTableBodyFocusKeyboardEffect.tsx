import { useRecordTableRowFocusHotkeys } from '@/object-record/record-table/hooks/useRecordTableRowFocusHotkeys';
import { usePanePageScopedId } from '@/pane-page/hooks/usePanePageScopedId';
import { PageFocusId } from '@/types/PageFocusId';

export const RecordTableBodyFocusKeyboardEffect = () => {
  const recordIndexFocusId = usePanePageScopedId(PageFocusId.RecordIndex);

  useRecordTableRowFocusHotkeys({
    focusId: recordIndexFocusId,
  });

  return null;
};
