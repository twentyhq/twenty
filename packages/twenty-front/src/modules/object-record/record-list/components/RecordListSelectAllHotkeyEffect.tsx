import { useSelectAllRows } from '@/object-record/record-table/hooks/internal/useSelectAllRows';
import { usePanePageScopedId } from '@/pane-page/hooks/usePanePageScopedId';
import { PageFocusId } from '@/types/PageFocusId';
import { useHotkeysOnFocusedElement } from '@/ui/utilities/hotkey/hooks/useHotkeysOnFocusedElement';

export const RecordListSelectAllHotkeyEffect = () => {
  const recordIndexFocusId = usePanePageScopedId(PageFocusId.RecordIndex);

  const { selectAllRows } = useSelectAllRows();

  useHotkeysOnFocusedElement({
    keys: ['ctrl+a', 'meta+a'],
    callback: selectAllRows,
    focusId: recordIndexFocusId,
    dependencies: [selectAllRows, recordIndexFocusId],
    options: {
      enableOnFormTags: false,
    },
  });

  return null;
};
