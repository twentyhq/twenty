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
  const { listQuery, adjacentQuery } = getQueryOptions(direction);
  const neighbor = useFindManyRecords(adjacentQuery);
  const shouldWrap =
    !adjacentQuery.skip && !neighbor.loading && neighbor.totalCount === 0;
  const boundary = useFindManyRecords({
    ...listQuery,
    skip: !shouldWrap,
  });

  return {
    adjacentRecordId: shouldWrap
      ? boundary.records[0]?.id
      : neighbor.records[0]?.id,
    loading:
      adjacentQuery.skip ||
      neighbor.loading ||
      (shouldWrap && boundary.loading),
  };
};
