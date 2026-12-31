import { useStore } from 'jotai';
import { useContext, useEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { useActiveRecordBoardCard } from '@/object-record/record-board/hooks/useActiveRecordBoardCard';
import { useFocusedRecordBoardCard } from '@/object-record/record-board/hooks/useFocusedRecordBoardCard';
import { recordBoardRecordIdsByColumnComponentSelector } from '@/object-record/record-board/states/selectors/recordBoardRecordIdsByColumnComponentSelector';
import { getBoardCardIndexesOfRecordId } from '@/object-record/record-board/utils/getBoardCardIndexesOfRecordId';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { recordIndexFocusToRestoreComponentState } from '@/object-record/record-index/states/recordIndexFocusToRestoreComponentState';
import { recordIndexAllRecordIdsComponentSelector } from '@/object-record/record-index/states/selectors/recordIndexAllRecordIdsComponentSelector';
import { useFocusedRecordListRow } from '@/object-record/record-list/hooks/useFocusedRecordListRow';
import { recordListNavigableRecordIdsComponentSelector } from '@/object-record/record-list/states/selectors/recordListNavigableRecordIdsComponentSelector';
import { useActiveRecordTableRow } from '@/object-record/record-table/hooks/useActiveRecordTableRow';
import { useFocusedRecordTableRow } from '@/object-record/record-table/hooks/useFocusedRecordTableRow';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { usePanePageScopedId } from '@/pane-page/hooks/usePanePageScopedId';
import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { PageFocusId } from '@/types/PageFocusId';
import { currentFocusIdSelector } from '@/ui/utilities/focus/states/currentFocusIdSelector';
import { useAtomComponentSelectorCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorCallbackState';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';

export const RecordIndexFocusRestoreEffect = () => {
  const { recordIndexId } = useRecordIndexContextOrThrow();

  const store = useStore();
  const pane = useContext(PaneContext);
  const recordIndexFocusId = usePanePageScopedId(PageFocusId.RecordIndex);

  const recordIndexFocusToRestore = useAtomComponentStateCallbackState(
    recordIndexFocusToRestoreComponentState,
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

  const { focusRecordTableRow } = useFocusedRecordTableRow(recordIndexId);
  const { deactivateRecordTableRow } = useActiveRecordTableRow(recordIndexId);
  const { focusBoardCard } = useFocusedRecordBoardCard(recordIndexId);
  const { deactivateBoardCard } = useActiveRecordBoardCard(recordIndexId);
  const { focusRecordListRow } = useFocusedRecordListRow(recordIndexId);

  useEffect(() => {
    const restoreFocusWhenRecordIndexPageIsFocused = () => {
      const isInUnfocusedPane = isDefined(pane) && !pane.isFocused();

      if (
        isInUnfocusedPane ||
        store.get(currentFocusIdSelector.atom) !== recordIndexFocusId
      ) {
        return;
      }

      const focusToRestore = store.get(recordIndexFocusToRestore);

      if (!isDefined(focusToRestore)) {
        return;
      }

      store.set(recordIndexFocusToRestore, null);

      deactivateRecordTableRow();
      deactivateBoardCard();

      const { tableRowRecordId, boardCardRecordId, listRowRecordId } =
        focusToRestore;

      const tableRowIndex = isDefined(tableRowRecordId)
        ? store.get(recordIndexAllRecordIds).indexOf(tableRowRecordId)
        : -1;

      if (tableRowIndex !== -1) {
        focusRecordTableRow(tableRowIndex);
      }

      const boardCardIndexes = isDefined(boardCardRecordId)
        ? getBoardCardIndexesOfRecordId({
            recordIdsByColumn: store.get(recordBoardRecordIdsByColumn),
            recordId: boardCardRecordId,
          })
        : null;

      if (isDefined(boardCardIndexes)) {
        focusBoardCard(boardCardIndexes);
      }

      if (
        isDefined(listRowRecordId) &&
        store.get(recordListNavigableRecordIds).includes(listRowRecordId)
      ) {
        focusRecordListRow(listRowRecordId);
      }
    };

    restoreFocusWhenRecordIndexPageIsFocused();

    const unsubscribeFromCurrentFocusId = store.sub(
      currentFocusIdSelector.atom,
      restoreFocusWhenRecordIndexPageIsFocused,
    );
    const unsubscribeFromFocusedPanePosition = store.sub(
      focusedPanePositionState.atom,
      restoreFocusWhenRecordIndexPageIsFocused,
    );

    return () => {
      unsubscribeFromCurrentFocusId();
      unsubscribeFromFocusedPanePosition();
    };
  }, [
    store,
    pane,
    recordIndexFocusId,
    recordIndexFocusToRestore,
    recordIndexAllRecordIds,
    recordBoardRecordIdsByColumn,
    recordListNavigableRecordIds,
    deactivateRecordTableRow,
    deactivateBoardCard,
    focusRecordTableRow,
    focusBoardCard,
    focusRecordListRow,
  ]);

  return null;
};
