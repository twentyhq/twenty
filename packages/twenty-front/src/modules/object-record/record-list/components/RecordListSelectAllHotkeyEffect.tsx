import { useSelectAllRows } from '@/object-record/record-table/hooks/internal/useSelectAllRows';
import { PageFocusId } from '@/types/PageFocusId';
import { useHotkeysOnFocusedElement } from '@/ui/utilities/hotkey/hooks/useHotkeysOnFocusedElement';

export const RecordListSelectAllHotkeyEffect = () => {
  const { selectAllRows } = useSelectAllRows();

  useHotkeysOnFocusedElement({
    keys: ['ctrl+a', 'meta+a'],
    callback: selectAllRows,
    focusId: PageFocusId.RecordIndex,
    dependencies: [selectAllRows],
    options: {
      enableOnFormTags: false,
    },
  });

  return null;
};
