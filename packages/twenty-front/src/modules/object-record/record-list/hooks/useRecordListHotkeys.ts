import { useMoveFocusedRecordListRow } from '@/object-record/record-list/hooks/useMoveFocusedRecordListRow';
import { useSelectAllRows } from '@/object-record/record-selection/hooks/useSelectAllRows';
import { useHotkeysOnFocusedElement } from '@/ui/utilities/hotkey/hooks/useHotkeysOnFocusedElement';
import { Key } from 'ts-key-enum';

export const useRecordListHotkeys = (focusId: string) => {
  const { moveFocusedRecordListRow } = useMoveFocusedRecordListRow();
  const { selectAllRows } = useSelectAllRows();

  useHotkeysOnFocusedElement({
    keys: [Key.ArrowUp, `${Key.Shift}+${Key.Enter}`, 'k'],
    callback: () => moveFocusedRecordListRow('up'),
    focusId,
    dependencies: [moveFocusedRecordListRow, focusId],
  });

  useHotkeysOnFocusedElement({
    keys: [Key.ArrowDown, 'j'],
    callback: () => moveFocusedRecordListRow('down'),
    focusId,
    dependencies: [moveFocusedRecordListRow, focusId],
  });

  useHotkeysOnFocusedElement({
    keys: ['ctrl+a', 'meta+a'],
    callback: selectAllRows,
    focusId,
    dependencies: [selectAllRows, focusId],
    options: {
      enableOnFormTags: false,
      enableOnContentEditable: false,
    },
  });
};
