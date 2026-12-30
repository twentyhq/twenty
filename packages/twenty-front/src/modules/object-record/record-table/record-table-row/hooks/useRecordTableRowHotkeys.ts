import { useOpenRecordFromIndexView } from '@/object-record/record-index/hooks/useOpenRecordFromIndexView';
import { useRecordTableContextOrThrow } from '@/object-record/record-table/contexts/RecordTableContext';
import { useRecordTableRowContextOrThrow } from '@/object-record/record-table/contexts/RecordTableRowContext';
import { useResetRecordSelection } from '@/object-record/record-selection/hooks/useResetRecordSelection';
import { useRecordTableSelectAllHotkeys } from '@/object-record/record-table/hooks/useRecordTableSelectAllHotkeys';
import { useActiveRecordTableRow } from '@/object-record/record-table/hooks/useActiveRecordTableRow';
import { useFocusedRecordTableRow } from '@/object-record/record-table/hooks/useFocusedRecordTableRow';
import { useFocusRecordTableCell } from '@/object-record/record-table/record-table-cell/hooks/useFocusRecordTableCell';
import { getRecordTableCellFocusId } from '@/object-record/record-table/record-table-cell/utils/getRecordTableCellFocusId';
import { useToggleRecordSelection } from '@/object-record/record-selection/hooks/useToggleRecordSelection';
import { isRecordTableRowFocusActiveComponentState } from '@/object-record/record-table/states/isRecordTableRowFocusActiveComponentState';
import { usePushFocusItemToFocusStack } from '@/ui/utilities/focus/hooks/usePushFocusItemToFocusStack';
import { FocusComponentType } from '@/ui/utilities/focus/types/FocusComponentType';
import { useHotkeysOnFocusedElement } from '@/ui/utilities/hotkey/hooks/useHotkeysOnFocusedElement';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { Key } from 'ts-key-enum';
import { isDefined } from 'twenty-shared/utils';
import { useGetRecordTableRowIndex } from '@/object-record/record-table/record-table-row/hooks/useGetRecordTableRowIndex';

export const useRecordTableRowHotkeys = (focusId: string) => {
  const { recordId } = useRecordTableRowContextOrThrow();

  const { getRecordTableRowIndex } = useGetRecordTableRowIndex();

  const { toggleRecordSelection } = useToggleRecordSelection();

  const { openRecordFromIndexView } = useOpenRecordFromIndexView();

  const { activateRecordTableRow } = useActiveRecordTableRow();

  const setIsRecordTableRowFocusActive = useSetAtomComponentState(
    isRecordTableRowFocusActiveComponentState,
  );

  const { focusRecordTableCell } = useFocusRecordTableCell();

  const { pushFocusItemToFocusStack } = usePushFocusItemToFocusStack();

  const { recordTableId } = useRecordTableContextOrThrow();

  const handleSelectRow = () => {
    toggleRecordSelection({ recordId });
  };

  const handleSelectRowWithShift = () => {
    toggleRecordSelection({ recordId, shouldSelectRange: true });
  };

  const handleOpenRecordBesideCurrentPage = () => {
    openRecordFromIndexView({ recordId, shouldOpenBesideCurrentPage: true });

    const rowIndex = getRecordTableRowIndex();

    if (isDefined(rowIndex)) {
      activateRecordTableRow(rowIndex);
    }
  };

  const handleEnterRow = () => {
    const rowIndex = getRecordTableRowIndex();

    if (!isDefined(rowIndex)) {
      return;
    }

    setIsRecordTableRowFocusActive(false);
    const cellPosition = {
      row: rowIndex,
      column: 0,
    };
    focusRecordTableCell(cellPosition);

    const cellFocusId = getRecordTableCellFocusId({
      recordTableId,
      cellPosition,
    });

    pushFocusItemToFocusStack({
      focusId: cellFocusId,
      component: {
        type: FocusComponentType.RECORD_TABLE_CELL,
        instanceId: cellFocusId,
      },
    });
  };

  const { resetRecordSelection } = useResetRecordSelection(recordTableId);

  const { unfocusRecordTableRow } = useFocusedRecordTableRow(recordTableId);

  const handleEscape = () => {
    unfocusRecordTableRow();
    resetRecordSelection();
  };

  useHotkeysOnFocusedElement({
    keys: ['x'],
    callback: handleSelectRow,
    focusId,
    dependencies: [handleSelectRow],
  });

  useHotkeysOnFocusedElement({
    keys: [`${Key.Shift}+x`],
    callback: handleSelectRowWithShift,
    focusId,
    dependencies: [handleSelectRowWithShift],
  });

  useHotkeysOnFocusedElement({
    keys: [`${Key.Control}+${Key.Enter}`, `${Key.Meta}+${Key.Enter}`],
    callback: handleOpenRecordBesideCurrentPage,
    focusId,
    dependencies: [handleOpenRecordBesideCurrentPage],
  });

  useHotkeysOnFocusedElement({
    keys: [Key.Enter],
    callback: handleEnterRow,
    focusId,
    dependencies: [handleEnterRow],
  });

  useHotkeysOnFocusedElement({
    keys: [Key.Escape],
    callback: handleEscape,
    focusId,
    dependencies: [handleEscape],
  });

  useRecordTableSelectAllHotkeys({ focusId });
};
