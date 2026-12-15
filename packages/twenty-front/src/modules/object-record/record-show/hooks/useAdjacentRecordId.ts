import { getAdjacentRecordResult } from '@/object-record/record-show/utils/getAdjacentRecordResult';
import { getAdjacentRecordQueryState } from '@/object-record/record-show/utils/getAdjacentRecordQueryState';
import { useFindManyRecords } from '@/object-record/hooks/useFindManyRecords';
import { useRecordPaginationQueryOptions } from '@/object-record/record-show/hooks/useRecordPaginationQueryOptions';

export const useAdjacentRecordId = ({
  objectNameSingular,
  objectRecordId,
  direction,
}: {
  objectNameSingular: string;
  objectRecordId: string;
  direction: 'previous' | 'next';
}) => {
  const getQueryOptions = useRecordPaginationQueryOptions({
    objectNameSingular,
    objectRecordId,
    // The cursor encodes the sort values, and the cache keeps the old cursor when the record is edited
    currentRecordFetchPolicy: 'network-only',
  });
  const { listQuery, adjacentQuery, isCurrentRecordLoading } =
    getQueryOptions(direction);
  const neighbor = useFindManyRecords({
    ...adjacentQuery,
    shouldIncludeTotalCount: false,
  });
  const queryState = getAdjacentRecordQueryState({
    isCurrentRecordLoading,
    isAdjacentQuerySkipped: adjacentQuery.skip,
    neighbor,
  });
  const boundary = useFindManyRecords({
    ...listQuery,
    shouldIncludeTotalCount: false,
    skip: !queryState.shouldWrap,
  });

  return getAdjacentRecordResult({
    objectRecordId,
    queryState,
    boundaryRecordId: boundary.records[0]?.id,
    isBoundaryLoading: boundary.loading,
  });
};
