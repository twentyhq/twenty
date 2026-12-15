import {
  type ApolloClient,
  type ErrorLike,
  type ObservableQuery,
  type OperationVariables,
  type WatchQueryFetchPolicy,
} from '@apollo/client';
import { isNonEmptyString } from '@sniptt/guards';
import { useCallback } from 'react';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type ObjectMetadataItemIdentifier } from '@/object-metadata/types/ObjectMetadataItemIdentifier';
import { isAggregationEnabled } from '@/object-metadata/utils/isAggregationEnabled';
import { getRecordsFromRecordConnection } from '@/object-record/cache/utils/getRecordsFromRecordConnection';
import { type RecordGqlEdge } from '@/object-record/graphql/types/RecordGqlEdge';
import { type RecordGqlOperationFindManyResult } from '@/object-record/graphql/types/RecordGqlOperationFindManyResult';
import { useHandleFindManyRecordsError } from '@/object-record/hooks/useHandleFindManyRecordsError';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { type OnFindManyRecordsCompleted } from '@/object-record/types/OnFindManyRecordsCompleted';
import { filterUniqueRecordEdgesByCursor } from '@/object-record/utils/filterUniqueRecordEdgesByCursor';
import { getQueryIdentifier } from '@/object-record/utils/getQueryIdentifier';
import {
  type RecordGqlFields,
  type RecordGqlOperationVariables,
} from 'twenty-shared/types';

import { DEFAULT_SEARCH_REQUEST_LIMIT } from '@/object-record/constants/DefaultSearchRequestLimit';
import { cursorFamilyState } from '@/object-record/states/cursorFamilyState';
import { hasFetchedMoreRecordsFamilyState } from '@/object-record/states/hasFetchedMoreRecordsFamilyState';
import { hasNextPageFamilyState } from '@/object-record/states/hasNextPageFamilyState';
import { useStore } from 'jotai';
import {
  getConnectionTypename,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';

export type UseFindManyRecordsParams<T> = ObjectMetadataItemIdentifier &
  RecordGqlOperationVariables & {
    onCompleted?: OnFindManyRecordsCompleted<T>;
    skip?: boolean;
    recordGqlFields?: RecordGqlFields;
    fetchPolicy?: WatchQueryFetchPolicy;
  };

type UseFindManyRecordsStateParams<
  T,
  TData = RecordGqlOperationFindManyResult,
> = Omit<
  UseFindManyRecordsParams<T>,
  'skip' | 'recordGqlFields' | 'fetchPolicy' | 'onCompleted'
> & {
  data: RecordGqlOperationFindManyResult | undefined;
  error: ErrorLike | undefined;
  fetchMore<
    TFetchData = TData,
    TFetchVars extends OperationVariables = OperationVariables,
  >(
    fetchMoreOptions: ObservableQuery.FetchMoreOptions<
      TData,
      OperationVariables,
      TFetchData,
      TFetchVars
    >,
  ): Promise<ApolloClient.QueryResult<TFetchData>>;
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

  // TODO: put this into a util inspired from https://github.com/apollographql/apollo-client/blob/master/src/utilities/policies/pagination.ts
  // This function is equivalent to merge function + read function in field policy
  const fetchMoreRecordsLazy = useCallback(
    async (limit = DEFAULT_SEARCH_REQUEST_LIMIT) => {
      const hasNextPageLocal = store.get(
        hasNextPageFamilyState.atomFamily(queryIdentifier),
      );

      const lastCursorLocal = store.get(
        cursorFamilyState.atomFamily(queryIdentifier),
      );

      // Remote objects does not support hasNextPage. We cannot rely on it to fetch more records.
      if (
        hasNextPageLocal ||
        (!isAggregationEnabled(objectMetadataItem) && !error)
      ) {
        try {
          const { data: fetchMoreDataResult } = await fetchMore({
            variables: {
              limit,
              filter,
              orderBy,
              lastCursor: isNonEmptyString(lastCursorLocal)
                ? lastCursorLocal
                : undefined,
            },
            updateQuery: (prev, { fetchMoreResult }) => {
              const previousEdges =
                prev?.[objectMetadataItem.namePlural]?.edges;
              const nextEdges =
                fetchMoreResult?.[objectMetadataItem.namePlural]?.edges;

              let newEdges: RecordGqlEdge[] = previousEdges ?? [];

              if (isNonEmptyArray(nextEdges)) {
                newEdges = filterUniqueRecordEdgesByCursor([
                  ...newEdges,
                  ...(fetchMoreResult?.[objectMetadataItem.namePlural]?.edges ??
                    []),
                ]);
              }

              const pageInfo =
                fetchMoreResult?.[objectMetadataItem.namePlural]?.pageInfo;

              if (isDefined(pageInfo)) {
                store.set(
                  cursorFamilyState.atomFamily(queryIdentifier),
                  pageInfo.endCursor ?? '',
                );
                store.set(
                  hasFetchedMoreRecordsFamilyState.atomFamily(queryIdentifier),
                  true,
                );
                store.set(
                  hasNextPageFamilyState.atomFamily(queryIdentifier),
                  pageInfo.hasNextPage ?? false,
                );
              }

              return Object.assign({}, prev, {
                [objectMetadataItem.namePlural]: {
                  __typename: getConnectionTypename(
                    objectMetadataItem.nameSingular,
                  ),
                  edges: newEdges,
                  pageInfo:
                    fetchMoreResult?.[objectMetadataItem.namePlural].pageInfo,
                  totalCount:
                    fetchMoreResult?.[objectMetadataItem.namePlural].totalCount,
                },
              } as RecordGqlOperationFindManyResult);
            },
          });

          return {
            data: fetchMoreDataResult?.[objectMetadataItem.namePlural],
            totalCount:
              fetchMoreDataResult?.[objectMetadataItem.namePlural]?.totalCount,
            records: getRecordsFromRecordConnection({
              recordConnection: {
                edges:
                  fetchMoreDataResult?.[objectMetadataItem.namePlural]?.edges ??
                  [],
                pageInfo:
                  fetchMoreDataResult?.[objectMetadataItem.namePlural]
                    ?.pageInfo,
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
