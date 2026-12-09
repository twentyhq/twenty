import { useEffect } from 'react';

import { useActiveRecordBoardCard } from '@/object-record/record-board/hooks/useActiveRecordBoardCard';
import { useFocusedRecordBoardCard } from '@/object-record/record-board/hooks/useFocusedRecordBoardCard';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useActiveRecordTableRow } from '@/object-record/record-table/hooks/useActiveRecordTableRow';
import { useFocusedRecordTableRow } from '@/object-record/record-table/hooks/useFocusedRecordTableRow';

export const RecordIndexLeaveCleanupEffect = () => {
  const { recordIndexId } = useRecordIndexContextOrThrow();

  const { unfocusRecordTableRow } = useFocusedRecordTableRow(recordIndexId);
  const { deactivateRecordTableRow } = useActiveRecordTableRow(recordIndexId);
  const { unfocusBoardCard } = useFocusedRecordBoardCard(recordIndexId);
  const { deactivateBoardCard } = useActiveRecordBoardCard(recordIndexId);

  useEffect(
    () => () => {
      unfocusRecordTableRow();
      deactivateRecordTableRow();
      unfocusBoardCard();
      deactivateBoardCard();
    },
    [
      unfocusRecordTableRow,
      deactivateRecordTableRow,
      unfocusBoardCard,
      deactivateBoardCard,
    ],
  );

  return null;
};
