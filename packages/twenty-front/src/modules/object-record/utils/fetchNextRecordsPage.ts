import {
  type ApolloClient,
  type ObservableQuery,
  type OperationVariables,
} from '@apollo/client';
import { isNonEmptyString } from '@sniptt/guards';
import { type useStore } from 'jotai';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type RecordGqlEdge } from '@/object-record/graphql/types/RecordGqlEdge';
import { type RecordGqlOperationFindManyResult } from '@/object-record/graphql/types/RecordGqlOperationFindManyResult';
import { cursorFamilyState } from '@/object-record/states/cursorFamilyState';
import { hasNextPageFamilyState } from '@/object-record/states/hasNextPageFamilyState';
import { filterUniqueRecordEdgesByCursor } from '@/object-record/utils/filterUniqueRecordEdgesByCursor';
import {
  getConnectionTypename,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';

export type FetchMoreRecords = <
  TFetchData = RecordGqlOperationFindManyResult,
  TFetchVars extends OperationVariables = OperationVariables,
>(
  fetchMoreOptions: ObservableQuery.FetchMoreOptions<
    RecordGqlOperationFindManyResult,
    OperationVariables,
    TFetchData,
    TFetchVars
  >,
) => Promise<ApolloClient.QueryResult<TFetchData>>;

// TODO: put this into a util inspired from https://github.com/apollographql/apollo-client/blob/master/src/utilities/policies/pagination.ts
// This function is equivalent to merge function + read function in field policy
export const fetchNextRecordsPage = async ({
  store,
  queryIdentifier,
  objectMetadataItem,
  fetchMore,
  variables,
  onPageMerged,
}: {
  store: ReturnType<typeof useStore>;
  queryIdentifier: string;
  objectMetadataItem: EnrichedObjectMetadataItem;
  fetchMore: FetchMoreRecords;
  variables: OperationVariables;
  onPageMerged?: (
    edges: RecordGqlEdge[],
    page: RecordGqlOperationFindManyResult[string] | undefined,
  ) => void;
}) => {
  const lastCursor = store.get(cursorFamilyState.atomFamily(queryIdentifier));

  const { data } = await fetchMore({
    variables: {
      ...variables,
      lastCursor: isNonEmptyString(lastCursor) ? lastCursor : undefined,
    },
    updateQuery: (previousResult, { fetchMoreResult }) => {
      const page = fetchMoreResult?.[objectMetadataItem.namePlural];
      const previousEdges =
        previousResult?.[objectMetadataItem.namePlural]?.edges ?? [];

      const edges = isNonEmptyArray(page?.edges)
        ? filterUniqueRecordEdgesByCursor([...previousEdges, ...page.edges])
        : previousEdges;

      if (isDefined(page?.pageInfo)) {
        store.set(
          cursorFamilyState.atomFamily(queryIdentifier),
          page.pageInfo.endCursor ?? '',
        );
        store.set(
          hasNextPageFamilyState.atomFamily(queryIdentifier),
          page.pageInfo.hasNextPage ?? false,
        );
      }

      onPageMerged?.(edges, page);

      return Object.assign({}, previousResult, {
        [objectMetadataItem.namePlural]: {
          __typename: getConnectionTypename(objectMetadataItem.nameSingular),
          edges,
          pageInfo: page?.pageInfo,
          totalCount: page?.totalCount,
        },
      } as RecordGqlOperationFindManyResult);
    },
  });

  return data?.[objectMetadataItem.namePlural];
};
