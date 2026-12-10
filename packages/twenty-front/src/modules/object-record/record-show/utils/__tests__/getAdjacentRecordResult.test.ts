import { getAdjacentRecordQueryState } from '@/object-record/record-show/utils/getAdjacentRecordQueryState';
import { getAdjacentRecordResult } from '@/object-record/record-show/utils/getAdjacentRecordResult';
import { isDefined } from 'twenty-shared/utils';

const getResult = ({
  neighborRecordId,
  boundaryRecordId,
  isAdjacentQuerySkipped = false,
}: {
  neighborRecordId?: string;
  boundaryRecordId?: string;
  isAdjacentQuerySkipped?: boolean;
}) =>
  getAdjacentRecordResult({
    objectRecordId: 'current-record',
    queryState: getAdjacentRecordQueryState({
      isCurrentRecordLoading: false,
      isAdjacentQuerySkipped,
      neighbor: {
        records: isDefined(neighborRecordId) ? [{ id: neighborRecordId }] : [],
        loading: false,
      },
    }),
    boundaryRecordId,
    isBoundaryLoading: false,
  });

describe('getAdjacentRecordResult', () => {
  it('should return the neighbor when the list has one', () => {
    expect(
      getResult({
        neighborRecordId: 'neighbor-record',
        boundaryRecordId: 'first-record',
      }).adjacentRecordId,
    ).toBe('neighbor-record');
  });

  it('should wrap to the boundary record at the end of the list', () => {
    expect(
      getResult({ boundaryRecordId: 'first-record' }).adjacentRecordId,
    ).toBe('first-record');
  });

  it('should have no target when the record is alone in its list', () => {
    expect(
      getResult({ boundaryRecordId: 'current-record' }).adjacentRecordId,
    ).toBeUndefined();
  });

  it('should have no target while the adjacent query is skipped', () => {
    expect(
      getResult({
        boundaryRecordId: 'first-record',
        isAdjacentQuerySkipped: true,
      }),
    ).toEqual({ adjacentRecordId: undefined, isLoading: false });
  });
});
