import { useState } from 'react';
import { getRecordPositionInView } from '@/object-record/record-show/utils/getRecordPositionInView';

import { useFindManyRecords } from '@/object-record/hooks/useFindManyRecords';
import { useRecordPaginationQueryOptions } from '@/object-record/record-show/hooks/useRecordPaginationQueryOptions';

export const useRecordPositionInView = (record: {
  objectNameSingular: string;
  objectRecordId: string;
}) => {
  const getQueryOptions = useRecordPaginationQueryOptions(record);
  const { adjacentQuery: beforeQuery, isCurrentRecordLoading } =
    getQueryOptions('previous');
  const afterQuery = getQueryOptions('next').adjacentQuery;
  const before = useFindManyRecords(beforeQuery);
  const after = useFindManyRecords(afterQuery);

  const isLoading =
    isCurrentRecordLoading ||
    (!beforeQuery.skip && (before.loading || after.loading));
  const position = getRecordPositionInView({
    countBefore: beforeQuery.skip ? undefined : before.totalCount,
    countAfter: afterQuery.skip ? undefined : after.totalCount,
  });
  const [cached, setCached] = useState({ ...record, position });
  const isSameRecord =
    cached.objectNameSingular === record.objectNameSingular &&
    cached.objectRecordId === record.objectRecordId;

  if (
    !isLoading &&
    position.rankInView !== -1 &&
    (!isSameRecord ||
      cached.position.rankInView !== position.rankInView ||
      cached.position.totalCount !== position.totalCount)
  ) {
    setCached({ ...record, position });
  }

  if (isLoading) {
    return isSameRecord ? cached.position : getRecordPositionInView({});
  }

  return position;
};
