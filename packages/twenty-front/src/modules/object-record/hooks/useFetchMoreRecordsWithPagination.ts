import {
  fetchNextRecordsPage,
  type FetchMoreRecords,
} from '@/object-record/utils/fetchNextRecordsPage';
import { type ErrorLike, type WatchQueryFetchPolicy } from '@apollo/client';
import { useCallback, useMemo } from 'react';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type ObjectMetadataItemIdentifier } from '@/object-metadata/types/ObjectMetadataItemIdentifier';
import { isAggregationEnabled } from '@/object-metadata/utils/isAggregationEnabled';
import { getRecordsFromRecordConnection } from '@/object-record/cache/utils/getRecordsFromRecordConnection';
import { type RecordGqlOperationFindManyResult } from '@/object-record/graphql/types/RecordGqlOperationFindManyResult';
import { useHandleFindManyRecordsError } from '@/object-record/hooks/useHandleFindManyRecordsError';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { type OnFindManyRecordsCompleted } from '@/object-record/types/OnFindManyRecordsCompleted';
import { getQueryIdentifier } from '@/object-record/utils/getQueryIdentifier';
import {
  type RecordGqlFields,
  type RecordGqlOperationVariables,
} from 'twenty-shared/types';

import { hasNextPageFamilyState } from '@/object-record/states/hasNextPageFamilyState';
import { isFetchingMoreRecordsFamilyState } from '@/object-record/states/isFetchingMoreRecordsFamilyState';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';
import { useStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';

export type UseFindManyRecordsParams<T> = ObjectMetadataItemIdentifier &
  RecordGqlOperationVariables & {
    onCompleted?: OnFindManyRecordsCompleted<T>;
    skip?: boolean;
    recordGqlFields?: RecordGqlFields;
    fetchPolicy?: WatchQueryFetchPolicy;
  };

type UseFindManyRecordsStateParams<T> = Omit<
  UseFindManyRecordsParams<T>,
  'skip' | 'recordGqlFields' | 'fetchPolicy'
> & {
  data: RecordGqlOperationFindManyResult | undefined;
  error: ErrorLike | undefined;
  fetchMore: FetchMoreRecords;
  objectMetadataItem: EnrichedObjectMetadataItem;
};

export const useFetchMoreRecordsWithPagination = <
  T extends ObjectRecord = ObjectRecord,
>({
  objectNameSingular,
  filter,
  orderBy,
  limit,
  data,
  error,
  fetchMore,
  objectMetadataItem,
  onCompleted,
}: UseFindManyRecordsStateParams<T>) => {
  const store = useStore();
  const queryIdentifier = getQueryIdentifier({
    objectNameSingular,
    filter,
    limit,
    orderBy,
  });

  const hasNextPage = useAtomFamilyStateValue(
    hasNextPageFamilyState,
    queryIdentifier,
  );

  const setIsFetchingMoreRecords = useSetAtomFamilyState(
    isFetchingMoreRecordsFamilyState,
    queryIdentifier,
  );

  const { handleFindManyRecordsError } = useHandleFindManyRecordsError({
    objectMetadataItem,
  });

  const fetchMoreRecords = useCallback(async () => {
    const hasNextPageLocal = store.get(
      hasNextPageFamilyState.atomFamily(queryIdentifier),
    );

    // Remote objects does not support hasNextPage. We cannot rely on it to fetch more records.
    if (
      hasNextPageLocal ||
      (!isAggregationEnabled(objectMetadataItem) && !error)
    ) {
      setIsFetchingMoreRecords(true);

      try {
        const page = await fetchNextRecordsPage({
          store,
          queryIdentifier,
          objectMetadataItem,
          fetchMore,
          variables: { filter, orderBy },
          onPageMerged: (edges, mergedPage) =>
            onCompleted?.(
              getRecordsFromRecordConnection({
                recordConnection: { edges, pageInfo: mergedPage?.pageInfo },
              }) as T[],
              {
                pageInfo: mergedPage?.pageInfo,
                totalCount: mergedPage?.totalCount,
              },
            ),
        });

        return {
          data: page,
        };
      } catch (error) {
        handleFindManyRecordsError(error as ErrorLike);
        return { error: error as ErrorLike };
      } finally {
        setIsFetchingMoreRecords(false);
      }
    }
  }, [
    objectMetadataItem,
    error,
    setIsFetchingMoreRecords,
    fetchMore,
    filter,
    orderBy,
    onCompleted,
    handleFindManyRecordsError,
    queryIdentifier,
    store,
  ]);

  const totalCount = data?.[objectMetadataItem.namePlural]?.totalCount;

  const recordConnection = data?.[objectMetadataItem.namePlural];

  const records = useMemo(
    () =>
      isDefined(recordConnection)
        ? getRecordsFromRecordConnection<T>({
            recordConnection,
          })
        : [],
    [recordConnection],
  );

  return {
    fetchMoreRecords,
    totalCount,
    records,
    hasNextPage,
  };
};
