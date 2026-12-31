import { type BoardCardIndexes } from '@/object-record/record-board/types/BoardCardIndexes';

export const getBoardCardIndexesOfRecordId = ({
  recordIdsByColumn,
  recordId,
}: {
  recordIdsByColumn: string[][];
  recordId: string;
}): BoardCardIndexes | null => {
  const columnIndex = recordIdsByColumn.findIndex((recordIds) =>
    recordIds.includes(recordId),
  );

  if (columnIndex === -1) {
    return null;
  }

  return {
    columnIndex,
    rowIndex: recordIdsByColumn[columnIndex].indexOf(recordId),
  };
};
