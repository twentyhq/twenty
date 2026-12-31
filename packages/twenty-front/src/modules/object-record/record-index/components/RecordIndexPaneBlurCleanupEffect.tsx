import { useStore } from 'jotai';
import { useContext, useEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { useFocusedRecordBoardCard } from '@/object-record/record-board/hooks/useFocusedRecordBoardCard';
import { activeRecordBoardCardIndexesComponentState } from '@/object-record/record-board/states/activeRecordBoardCardIndexesComponentState';
import { focusedRecordBoardCardIndexesComponentState } from '@/object-record/record-board/states/focusedRecordBoardCardIndexesComponentState';
import { recordBoardRecordIdsByColumnComponentSelector } from '@/object-record/record-board/states/selectors/recordBoardRecordIdsByColumnComponentSelector';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { recordIndexFocusToRestoreComponentState } from '@/object-record/record-index/states/recordIndexFocusToRestoreComponentState';
import { recordIndexAllRecordIdsComponentSelector } from '@/object-record/record-index/states/selectors/recordIndexAllRecordIdsComponentSelector';
import { useFocusedRecordListRow } from '@/object-record/record-list/hooks/useFocusedRecordListRow';
import { focusedRecordListRowRecordIdComponentState } from '@/object-record/record-list/states/focusedRecordListRowRecordIdComponentState';
import { useFocusedRecordTableRow } from '@/object-record/record-table/hooks/useFocusedRecordTableRow';
import { useUnfocusRecordTableCell } from '@/object-record/record-table/record-table-cell/hooks/useUnfocusRecordTableCell';
import { activeRecordTableRowIndexComponentState } from '@/object-record/record-table/states/activeRecordTableRowIndexComponentState';
import { focusedRecordTableRowIndexComponentState } from '@/object-record/record-table/states/focusedRecordTableRowIndexComponentState';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { useAtomComponentSelectorCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorCallbackState';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';

export const RecordIndexPaneBlurCleanupEffect = () => {
  const { recordIndexId } = useRecordIndexContextOrThrow();

  const store = useStore();
  const pane = useContext(PaneContext);

  const recordIndexFocusToRestore = useAtomComponentStateCallbackState(
    recordIndexFocusToRestoreComponentState,
    recordIndexId,
  );
  const focusedRecordTableRowIndex = useAtomComponentStateCallbackState(
    focusedRecordTableRowIndexComponentState,
    recordIndexId,
  );
  const activeRecordTableRowIndex = useAtomComponentStateCallbackState(
    activeRecordTableRowIndexComponentState,
    recordIndexId,
  );
  const focusedRecordBoardCardIndexes = useAtomComponentStateCallbackState(
    focusedRecordBoardCardIndexesComponentState,
    recordIndexId,
  );
  const activeRecordBoardCardIndexes = useAtomComponentStateCallbackState(
    activeRecordBoardCardIndexesComponentState,
    recordIndexId,
  );
  const focusedRecordListRowRecordId = useAtomComponentStateCallbackState(
    focusedRecordListRowRecordIdComponentState,
    recordIndexId,
  );
  const recordIndexAllRecordIds = useAtomComponentSelectorCallbackState(
    recordIndexAllRecordIdsComponentSelector,
    recordIndexId,
  );
  const recordBoardRecordIdsByColumn = useAtomComponentSelectorCallbackState(
    recordBoardRecordIdsByColumnComponentSelector,
    recordIndexId,
  );

  const { unfocusRecordTableCell } = useUnfocusRecordTableCell(recordIndexId);
  const { unfocusRecordTableRow } = useFocusedRecordTableRow(recordIndexId);
  const { unfocusBoardCard } = useFocusedRecordBoardCard(recordIndexId);
  const { unfocusRecordListRow } = useFocusedRecordListRow(recordIndexId);

  useEffect(() => {
    const getTableRowRecordIdToRestore = () => {
      const tableRowIndex =
        store.get(focusedRecordTableRowIndex) ??
        store.get(activeRecordTableRowIndex);

      if (!isDefined(tableRowIndex)) {
        return null;
      }

      return store.get(recordIndexAllRecordIds)[tableRowIndex] ?? null;
    };

    const getBoardCardRecordIdToRestore = () => {
      const boardCardIndexes =
        store.get(focusedRecordBoardCardIndexes) ??
        store.get(activeRecordBoardCardIndexes);

      if (!isDefined(boardCardIndexes)) {
        return null;
      }

      const recordIdsOfColumn = store.get(recordBoardRecordIdsByColumn)[
        boardCardIndexes.columnIndex
      ];

      return recordIdsOfColumn?.[boardCardIndexes.rowIndex] ?? null;
    };

    const leaveFocusWhenPaneIsUnfocused = () => {
      if (!isDefined(pane) || pane.isFocused()) {
        return;
      }

      const tableRowRecordId = getTableRowRecordIdToRestore();
      const boardCardRecordId = getBoardCardRecordIdToRestore();
      const listRowRecordId = store.get(focusedRecordListRowRecordId);

      if (
        isDefined(tableRowRecordId) ||
        isDefined(boardCardRecordId) ||
        isDefined(listRowRecordId)
      ) {
        store.set(recordIndexFocusToRestore, {
          tableRowRecordId,
          boardCardRecordId,
          listRowRecordId,
        });
      }

      unfocusRecordTableCell();
      unfocusRecordTableRow();
      unfocusBoardCard();
      unfocusRecordListRow();
    };

    leaveFocusWhenPaneIsUnfocused();

    return store.sub(
      focusedPanePositionState.atom,
      leaveFocusWhenPaneIsUnfocused,
    );
  }, [
    store,
    pane,
    recordIndexFocusToRestore,
    focusedRecordTableRowIndex,
    activeRecordTableRowIndex,
    focusedRecordBoardCardIndexes,
    activeRecordBoardCardIndexes,
    focusedRecordListRowRecordId,
    recordIndexAllRecordIds,
    recordBoardRecordIdsByColumn,
    unfocusRecordTableCell,
    unfocusRecordTableRow,
    unfocusBoardCard,
    unfocusRecordListRow,
  ]);

  return null;
};
