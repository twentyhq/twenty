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
  });
  const { listQuery, adjacentQuery, isCurrentRecordLoading } =
    getQueryOptions(direction);
  const neighbor = useFindManyRecords(adjacentQuery);
  const { shouldWrap, adjacentRecordId, isLoading } =
    getAdjacentRecordQueryState({
      isCurrentRecordLoading,
      isAdjacentQuerySkipped: adjacentQuery.skip,
      neighbor,
    });
  const boundary = useFindManyRecords({ ...listQuery, skip: !shouldWrap });

  return shouldWrap
    ? { adjacentRecordId: boundary.records[0]?.id, isLoading: boundary.loading }
    : { adjacentRecordId, isLoading };
};
