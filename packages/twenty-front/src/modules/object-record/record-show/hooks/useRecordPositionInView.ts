import { isDefined } from 'twenty-shared/utils';
import { useState } from 'react';
import { getRecordPositionInView } from '@/object-record/record-show/utils/getRecordPositionInView';

import { useFindManyRecords } from '@/object-record/hooks/useFindManyRecords';
import { useRecordPaginationQueryOptions } from '@/object-record/record-show/hooks/useRecordPaginationQueryOptions';

export const useRecordPositionInView = ({
  skip,
  ...record
}: {
  objectNameSingular: string;
  objectRecordId: string;
  skip: boolean;
}) => {
  const getQueryOptions = useRecordPaginationQueryOptions({ ...record, skip });
  const { countBeforeQuery, listQuery, isPositionUnsupported } =
    getQueryOptions('previous');
  const before = useFindManyRecords(countBeforeQuery);
  const list = useFindManyRecords({
    ...listQuery,
    skip: countBeforeQuery.skip,
    fetchPolicy: 'network-only',
  });

  const [cached, setCached] =
    useState<ReturnType<typeof getRecordPositionInView>>(null);
  const hasCountError = isDefined(before.error) || isDefined(list.error);
  const hasCounts =
    !countBeforeQuery.skip &&
    !before.loading &&
    !list.loading &&
    !hasCountError;
  const position = getRecordPositionInView({
    record,
    previous: isPositionUnsupported || hasCountError ? null : cached,
    countBefore: hasCounts ? before.totalCount : undefined,
    totalCount: hasCounts ? list.totalCount : undefined,
  });

  if (position !== cached) {
    setCached(position);
  }

  return position;
};
