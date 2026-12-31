import { getBoardCardIndexesOfRecordId } from '@/object-record/record-board/utils/getBoardCardIndexesOfRecordId';

describe('getBoardCardIndexesOfRecordId', () => {
  const recordIdsByColumn = [['a', 'b'], [], ['c', 'd']];

  it('should return the column and the row of a record', () => {
    expect(
      getBoardCardIndexesOfRecordId({ recordIdsByColumn, recordId: 'd' }),
    ).toEqual({ columnIndex: 2, rowIndex: 1 });
  });

  it('should return null for a record that is not on the board', () => {
    expect(
      getBoardCardIndexesOfRecordId({ recordIdsByColumn, recordId: 'e' }),
    ).toBeNull();
  });
});
