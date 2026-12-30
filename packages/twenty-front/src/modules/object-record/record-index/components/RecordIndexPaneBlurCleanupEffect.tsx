import { useContext, useEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { useFocusedRecordBoardCard } from '@/object-record/record-board/hooks/useFocusedRecordBoardCard';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useFocusedRecordListRow } from '@/object-record/record-list/hooks/useFocusedRecordListRow';
import { useFocusedRecordTableRow } from '@/object-record/record-table/hooks/useFocusedRecordTableRow';
import { useUnfocusRecordTableCell } from '@/object-record/record-table/record-table-cell/hooks/useUnfocusRecordTableCell';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const RecordIndexPaneBlurCleanupEffect = () => {
  const { recordIndexId } = useRecordIndexContextOrThrow();

  const pane = useContext(PaneContext);
  const focusedPanePosition = useAtomStateValue(focusedPanePositionState);
  const isInUnfocusedPane =
    isDefined(pane) && pane.panePosition !== focusedPanePosition;

  const { unfocusRecordTableCell } = useUnfocusRecordTableCell(recordIndexId);
  const { unfocusRecordTableRow } = useFocusedRecordTableRow(recordIndexId);
  const { unfocusBoardCard } = useFocusedRecordBoardCard(recordIndexId);
  const { unfocusRecordListRow } = useFocusedRecordListRow(recordIndexId);

  useEffect(() => {
    if (!isInUnfocusedPane) {
      return;
    }

    unfocusRecordTableCell();
    unfocusRecordTableRow();
    unfocusBoardCard();
    unfocusRecordListRow();
  }, [
    isInUnfocusedPane,
    unfocusRecordTableCell,
    unfocusRecordTableRow,
    unfocusBoardCard,
    unfocusRecordListRow,
  ]);

  return null;
};
