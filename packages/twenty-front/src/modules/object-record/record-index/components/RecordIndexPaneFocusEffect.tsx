import { useStore } from 'jotai';
import { useContext, useEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { useActiveRecordBoardCard } from '@/object-record/record-board/hooks/useActiveRecordBoardCard';
import { useFocusedRecordBoardCard } from '@/object-record/record-board/hooks/useFocusedRecordBoardCard';
import { activeRecordBoardCardIndexesComponentState } from '@/object-record/record-board/states/activeRecordBoardCardIndexesComponentState';
import { focusedRecordBoardCardIndexesComponentState } from '@/object-record/record-board/states/focusedRecordBoardCardIndexesComponentState';
import { recordBoardRecordIdsByColumnComponentSelector } from '@/object-record/record-board/states/selectors/recordBoardRecordIdsByColumnComponentSelector';
import { getBoardCardIndexesOfRecordId } from '@/object-record/record-board/utils/getBoardCardIndexesOfRecordId';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { isRecordIndexFocusRestoredWithoutScrollComponentState } from '@/object-record/record-index/states/isRecordIndexFocusRestoredWithoutScrollComponentState';
import { recordIndexRecordIdToRefocusComponentState } from '@/object-record/record-index/states/recordIndexRecordIdToRefocusComponentState';
import { recordIndexViewTypeState } from '@/object-record/record-index/states/recordIndexViewTypeState';
import { recordIndexAllRecordIdsComponentSelector } from '@/object-record/record-index/states/selectors/recordIndexAllRecordIdsComponentSelector';
import { useFocusedRecordListRow } from '@/object-record/record-list/hooks/useFocusedRecordListRow';
import { focusedRecordListRowRecordIdComponentState } from '@/object-record/record-list/states/focusedRecordListRowRecordIdComponentState';
import { recordListNavigableRecordIdsComponentSelector } from '@/object-record/record-list/states/selectors/recordListNavigableRecordIdsComponentSelector';
import { useActiveRecordTableRow } from '@/object-record/record-table/hooks/useActiveRecordTableRow';
import { useFocusedRecordTableRow } from '@/object-record/record-table/hooks/useFocusedRecordTableRow';
import { useUnfocusRecordTableCell } from '@/object-record/record-table/record-table-cell/hooks/useUnfocusRecordTableCell';
import { activeRecordTableRowIndexComponentState } from '@/object-record/record-table/states/activeRecordTableRowIndexComponentState';
import { focusedRecordTableRowIndexComponentState } from '@/object-record/record-table/states/focusedRecordTableRowIndexComponentState';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { usePanePageScopedId } from '@/pane-page/hooks/usePanePageScopedId';
import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { PageFocusId } from '@/types/PageFocusId';
import { currentFocusIdSelector } from '@/ui/utilities/focus/states/currentFocusIdSelector';
import { useAtomComponentSelectorCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorCallbackState';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { ViewType } from '@/views/types/ViewType';

export const RecordIndexPaneFocusEffect = () => {
  const { recordIndexId } = useRecordIndexContextOrThrow();

  const store = useStore();
  const pane = useContext(PaneContext);
  const recordIndexFocusId = usePanePageScopedId(PageFocusId.RecordIndex);

  const recordIndexViewType = useAtomComponentStateCallbackState(
    recordIndexViewTypeState,
    recordIndexId,
  );
  const recordIndexRecordIdToRefocus = useAtomComponentStateCallbackState(
    recordIndexRecordIdToRefocusComponentState,
    recordIndexId,
  );
  const isRecordIndexFocusRestoredWithoutScroll =
    useAtomComponentStateCallbackState(
      isRecordIndexFocusRestoredWithoutScrollComponentState,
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
  const recordListNavigableRecordIds = useAtomComponentSelectorCallbackState(
    recordListNavigableRecordIdsComponentSelector,
    recordIndexId,
  );

  const { unfocusRecordTableCell } = useUnfocusRecordTableCell(recordIndexId);
  const { focusRecordTableRow, unfocusRecordTableRow } =
    useFocusedRecordTableRow(recordIndexId);
  const { deactivateRecordTableRow } = useActiveRecordTableRow(recordIndexId);
  const { focusBoardCard, unfocusBoardCard } =
    useFocusedRecordBoardCard(recordIndexId);
  const { deactivateBoardCard } = useActiveRecordBoardCard(recordIndexId);
  const { focusRecordListRow, unfocusRecordListRow } =
    useFocusedRecordListRow(recordIndexId);

  useEffect(() => {
    const getFocusedRecordId = () => {
      const viewType = store.get(recordIndexViewType);

      if (viewType === ViewType.LIST) {
        return store.get(focusedRecordListRowRecordId);
      }

      if (viewType === ViewType.KANBAN) {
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
      }

      if (viewType !== ViewType.TABLE) {
        return null;
      }

      const tableRowIndex =
        store.get(focusedRecordTableRowIndex) ??
        store.get(activeRecordTableRowIndex);

      if (!isDefined(tableRowIndex)) {
        return null;
      }

      return store.get(recordIndexAllRecordIds)[tableRowIndex] ?? null;
    };

    const focusRecord = (recordId: string) => {
      const viewType = store.get(recordIndexViewType);

      if (viewType === ViewType.LIST) {
        if (store.get(recordListNavigableRecordIds).includes(recordId)) {
          focusRecordListRow(recordId);
        }

        return;
      }

      if (viewType === ViewType.KANBAN) {
        const boardCardIndexes = getBoardCardIndexesOfRecordId({
          recordIdsByColumn: store.get(recordBoardRecordIdsByColumn),
          recordId,
        });

        if (isDefined(boardCardIndexes)) {
          focusBoardCard(boardCardIndexes);
        }

        return;
      }

      if (viewType !== ViewType.TABLE) {
        return;
      }

      const tableRowIndex = store
        .get(recordIndexAllRecordIds)
        .indexOf(recordId);

      if (tableRowIndex !== -1) {
        focusRecordTableRow(tableRowIndex);
      }
    };

    const leaveFocusWhenPaneIsUnfocused = () => {
      if (!isDefined(pane) || pane.isFocused()) {
        return;
      }

      const focusedRecordId = getFocusedRecordId();

      if (isDefined(focusedRecordId)) {
        store.set(recordIndexRecordIdToRefocus, focusedRecordId);
      }

      unfocusRecordTableCell();
      unfocusRecordTableRow();
      unfocusBoardCard();
      unfocusRecordListRow();
    };

    const refocusRecordWhenRecordIndexIsFocused = () => {
      const isInUnfocusedPane = isDefined(pane) && !pane.isFocused();
      const recordIdToRefocus = store.get(recordIndexRecordIdToRefocus);

      if (
        isInUnfocusedPane ||
        !isDefined(recordIdToRefocus) ||
        store.get(currentFocusIdSelector.atom) !== recordIndexFocusId
      ) {
        return;
      }

      store.set(recordIndexRecordIdToRefocus, null);

      deactivateRecordTableRow();
      deactivateBoardCard();
      focusRecord(recordIdToRefocus);
      store.set(isRecordIndexFocusRestoredWithoutScroll, true);
    };

    const syncFocusWithFocusedPane = () => {
      leaveFocusWhenPaneIsUnfocused();
      refocusRecordWhenRecordIndexIsFocused();
    };

    const scrollToFocusedRecordAgain = () =>
      store.set(isRecordIndexFocusRestoredWithoutScroll, false);

    syncFocusWithFocusedPane();

    const unsubscribeCallbacks = [
      store.sub(focusedPanePositionState.atom, syncFocusWithFocusedPane),
      store.sub(
        currentFocusIdSelector.atom,
        refocusRecordWhenRecordIndexIsFocused,
      ),
      store.sub(focusedRecordTableRowIndex, scrollToFocusedRecordAgain),
      store.sub(focusedRecordBoardCardIndexes, scrollToFocusedRecordAgain),
      store.sub(focusedRecordListRowRecordId, scrollToFocusedRecordAgain),
    ];

    return () => {
      for (const unsubscribe of unsubscribeCallbacks) {
        unsubscribe();
      }
    };
  }, [
    store,
    pane,
    recordIndexFocusId,
    recordIndexViewType,
    recordIndexRecordIdToRefocus,
    isRecordIndexFocusRestoredWithoutScroll,
    focusedRecordTableRowIndex,
    activeRecordTableRowIndex,
    focusedRecordBoardCardIndexes,
    activeRecordBoardCardIndexes,
    focusedRecordListRowRecordId,
    recordIndexAllRecordIds,
    recordBoardRecordIdsByColumn,
    recordListNavigableRecordIds,
    unfocusRecordTableCell,
    focusRecordTableRow,
    unfocusRecordTableRow,
    deactivateRecordTableRow,
    focusBoardCard,
    unfocusBoardCard,
    deactivateBoardCard,
    focusRecordListRow,
    unfocusRecordListRow,
  ]);

  return null;
};
