import { type BoardCardIndexes } from '@/object-record/record-board/types/BoardCardIndexes';

export type RecordIndexFocusToRestore = {
  tableRowIndex: number | null;
  boardCardIndexes: BoardCardIndexes | null;
  listRowRecordId: string | null;
};
