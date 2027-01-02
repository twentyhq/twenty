import {
  fetchNextRecordsPage,
  type FetchMoreRecords,
} from '@/object-record/utils/fetchNextRecordsPage';
import { type UseFindManyRecordsParams } from '@/object-record/hooks/useFetchMoreRecordsWithPagination';
import { type ErrorLike } from '@apollo/client';
import { useCallback } from 'react';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { isAggregationEnabled } from '@/object-metadata/utils/isAggregationEnabled';
import { getRecordsFromRecordConnection } from '@/object-record/cache/utils/getRecordsFromRecordConnection';
import { type RecordGqlOperationFindManyResult } from '@/object-record/graphql/types/RecordGqlOperationFindManyResult';
import { useHandleFindManyRecordsError } from '@/object-record/hooks/useHandleFindManyRecordsError';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { getQueryIdentifier } from '@/object-record/utils/getQueryIdentifier';

import { DEFAULT_SEARCH_REQUEST_LIMIT } from '@/object-record/constants/DefaultSearchRequestLimit';
import { hasNextPageFamilyState } from '@/object-record/states/hasNextPageFamilyState';
import { useStore } from 'jotai';

type UseFindManyRecordsStateParams<T> = Omit<
  UseFindManyRecordsParams<T>,
  'skip' | 'recordGqlFields' | 'fetchPolicy' | 'onCompleted'
> & {
  data: RecordGqlOperationFindManyResult | undefined;
  error: ErrorLike | undefined;
  fetchMore: FetchMoreRecords;
  objectMetadataItem: EnrichedObjectMetadataItem;
  shouldToastOnError?: boolean;
};

export const useLazyFetchMoreRecordsWithPagination = <
  T extends ObjectRecord = ObjectRecord,
>({
  objectNameSingular,
  filter,
  orderBy,
  limit,
  error,
  fetchMore,
  objectMetadataItem,
  shouldToastOnError = true,
}: UseFindManyRecordsStateParams<T>) => {
  const store = useStore();
  const queryIdentifier = getQueryIdentifier({
    objectNameSingular,
    filter,
    limit,
    orderBy,
  });

  const { handleFindManyRecordsError } = useHandleFindManyRecordsError({
    objectMetadataItem,
  });

  const fetchMoreRecordsLazy = useCallback(
    async (limit = DEFAULT_SEARCH_REQUEST_LIMIT) => {
      const hasNextPageLocal = store.get(
        hasNextPageFamilyState.atomFamily(queryIdentifier),
      );

      // Remote objects does not support hasNextPage. We cannot rely on it to fetch more records.
      if (
        hasNextPageLocal ||
        (!isAggregationEnabled(objectMetadataItem) && !error)
      ) {
        try {
          const page = await fetchNextRecordsPage({
            store,
            queryIdentifier,
            objectMetadataItem,
            fetchMore,
            variables: { limit, filter, orderBy },
          });

          return {
            data: page,
            totalCount: page?.totalCount,
            records: getRecordsFromRecordConnection({
              recordConnection: {
                edges: page?.edges ?? [],
                pageInfo: page?.pageInfo,
              },
            }) as T[],
          };
        } catch (error) {
          if (shouldToastOnError) {
            handleFindManyRecordsError(error as ErrorLike);
          }
          return { error: error as ErrorLike };
        }
      }
    },
    [
      queryIdentifier,
      objectMetadataItem,
      error,
      fetchMore,
      filter,
      orderBy,
      handleFindManyRecordsError,
      shouldToastOnError,
      store,
    ],
  );

  return {
    fetchMoreRecordsLazy,
  };
};
