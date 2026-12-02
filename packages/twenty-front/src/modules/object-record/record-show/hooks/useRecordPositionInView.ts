import { isDefined } from 'twenty-shared/utils';
import { useState } from 'react';
import { getRecordPositionInView } from '@/object-record/record-show/utils/getRecordPositionInView';

import { useFindManyRecords } from '@/object-record/hooks/useFindManyRecords';
import { useRecordPaginationQueryOptions } from '@/object-record/record-show/hooks/useRecordPaginationQueryOptions';

export const useRecordPositionInView = (record: {
  objectNameSingular: string;
  objectRecordId: string;
}) => {
  const getQueryOptions = useRecordPaginationQueryOptions(record);
  const beforeQuery = getQueryOptions('previous').countQuery;
  const afterQuery = getQueryOptions('next').countQuery;
  const before = useFindManyRecords(beforeQuery);
  const after = useFindManyRecords(afterQuery);

  const [cached, setCached] =
    useState<ReturnType<typeof getRecordPositionInView>>(null);
  const hasCounts =
    !beforeQuery.skip &&
    !before.loading &&
    !after.loading &&
    !isDefined(before.error) &&
    !isDefined(after.error);
  const position = getRecordPositionInView({
    record,
    previous: cached,
    countBefore: hasCounts ? before.totalCount : undefined,
    countAfter: hasCounts ? after.totalCount : undefined,
  });

  if (position !== cached) {
    setCached(position);
  }

  return position;
};
