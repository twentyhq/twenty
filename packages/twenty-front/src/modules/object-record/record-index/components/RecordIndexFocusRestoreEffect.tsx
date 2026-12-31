import { useStore } from 'jotai';
import { useContext, useEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { useActiveRecordBoardCard } from '@/object-record/record-board/hooks/useActiveRecordBoardCard';
import { useFocusedRecordBoardCard } from '@/object-record/record-board/hooks/useFocusedRecordBoardCard';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { recordIndexFocusToRestoreComponentState } from '@/object-record/record-index/states/recordIndexFocusToRestoreComponentState';
import { useFocusedRecordListRow } from '@/object-record/record-list/hooks/useFocusedRecordListRow';
import { useActiveRecordTableRow } from '@/object-record/record-table/hooks/useActiveRecordTableRow';
import { useFocusedRecordTableRow } from '@/object-record/record-table/hooks/useFocusedRecordTableRow';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { usePanePageScopedId } from '@/pane-page/hooks/usePanePageScopedId';
import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { PageFocusId } from '@/types/PageFocusId';
import { currentFocusIdSelector } from '@/ui/utilities/focus/states/currentFocusIdSelector';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const RecordIndexFocusRestoreEffect = () => {
  const { recordIndexId } = useRecordIndexContextOrThrow();

  const store = useStore();
  const pane = useContext(PaneContext);
  const focusedPanePosition = useAtomStateValue(focusedPanePositionState);
  const isInUnfocusedPane =
    isDefined(pane) && pane.panePosition !== focusedPanePosition;

  const recordIndexFocusId = usePanePageScopedId(PageFocusId.RecordIndex);
  const currentFocusId = useAtomStateValue(currentFocusIdSelector);
  const isRecordIndexPageFocused =
    !isInUnfocusedPane && currentFocusId === recordIndexFocusId;

  const recordIndexFocusToRestore = useAtomComponentStateCallbackState(
    recordIndexFocusToRestoreComponentState,
    recordIndexId,
  );

  const { focusRecordTableRow } = useFocusedRecordTableRow(recordIndexId);
  const { deactivateRecordTableRow } = useActiveRecordTableRow(recordIndexId);
  const { focusBoardCard } = useFocusedRecordBoardCard(recordIndexId);
  const { deactivateBoardCard } = useActiveRecordBoardCard(recordIndexId);
  const { focusRecordListRow } = useFocusedRecordListRow(recordIndexId);

  useEffect(() => {
    if (!isRecordIndexPageFocused) {
      return;
    }

    const focusToRestore = store.get(recordIndexFocusToRestore);

    if (!isDefined(focusToRestore)) {
      return;
    }

    store.set(recordIndexFocusToRestore, null);

    deactivateRecordTableRow();
    deactivateBoardCard();

    if (isDefined(focusToRestore.tableRowIndex)) {
      focusRecordTableRow(focusToRestore.tableRowIndex);
    }

    if (isDefined(focusToRestore.boardCardIndexes)) {
      focusBoardCard(focusToRestore.boardCardIndexes);
    }

    if (isDefined(focusToRestore.listRowRecordId)) {
      focusRecordListRow(focusToRestore.listRowRecordId);
    }
  }, [
    isRecordIndexPageFocused,
    store,
    recordIndexFocusToRestore,
    deactivateRecordTableRow,
    deactivateBoardCard,
    focusRecordTableRow,
    focusBoardCard,
    focusRecordListRow,
  ]);

  return null;
};
