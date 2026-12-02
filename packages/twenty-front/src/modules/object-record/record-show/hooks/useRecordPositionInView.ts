import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { useFindManyRecords } from '@/object-record/hooks/useFindManyRecords';
import { useRecordPaginationQueryOptions } from '@/object-record/record-show/hooks/useRecordPaginationQueryOptions';

export const useRecordPositionInView = (record: {
  objectNameSingular: string;
  objectRecordId: string;
}) => {
  const getQueryOptions = useRecordPaginationQueryOptions(record);
  const beforeQuery = getQueryOptions('previous').adjacentQuery;
  const afterQuery = getQueryOptions('next').adjacentQuery;
  const before = useFindManyRecords(beforeQuery);
  const after = useFindManyRecords(afterQuery);

  const loading =
    beforeQuery.skip || afterQuery.skip || before.loading || after.loading;
  const totalCountBefore = before.totalCount;
  const totalCountAfter = after.totalCount;
  const rankInView = isDefined(totalCountBefore) ? totalCountBefore : -1;
  const totalCount =
    rankInView > -1 && isDefined(totalCountAfter)
      ? 1 + rankInView + totalCountAfter
      : 0;

  const [cachedPagination, setCachedPagination] = useState({
    rankInView,
    totalCount,
  });

  if (
    !loading &&
    rankInView > -1 &&
    (cachedPagination.rankInView !== rankInView ||
      cachedPagination.totalCount !== totalCount)
  ) {
    setCachedPagination({ rankInView, totalCount });
  }

  return {
    rankInView: loading ? cachedPagination.rankInView : rankInView,
    totalCount: loading ? cachedPagination.totalCount : totalCount,
  };
};
