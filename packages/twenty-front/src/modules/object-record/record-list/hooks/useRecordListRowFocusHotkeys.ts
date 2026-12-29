import { useMoveFocusedRecordListRow } from '@/object-record/record-list/hooks/useMoveFocusedRecordListRow';
import { useHotkeysOnFocusedElement } from '@/ui/utilities/hotkey/hooks/useHotkeysOnFocusedElement';
import { Key } from 'ts-key-enum';

export const useRecordListRowFocusHotkeys = ({
  focusId,
}: {
  focusId: string;
}) => {
  const { moveFocusedRecordListRow } = useMoveFocusedRecordListRow();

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
};
