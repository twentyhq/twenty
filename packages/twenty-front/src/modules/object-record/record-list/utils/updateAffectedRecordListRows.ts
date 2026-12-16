import { type ApolloClient, type ObservableQuery } from '@apollo/client';
import { captureMessage } from '@sentry/react';
import { isNonEmptyString } from '@sniptt/guards';
import {
  QUERY_MAX_RECORDS,
  QUERY_DEFAULT_LIMIT_RECORDS,
} from 'twenty-shared/constants';
import { type RecordGqlOperationFilter } from 'twenty-shared/types';
import {
  combineFilters,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';

import { type OrderByObjectMetadataItem } from '@/apollo/optimistic-effect/types/OrderByObjectMetadataItem';
import { type RecordGqlEdge } from '@/object-record/graphql/types/RecordGqlEdge';
import { type RecordGqlOperationFindManyResult } from '@/object-record/graphql/types/RecordGqlOperationFindManyResult';
import { mergeRecordListChanges } from '@/object-record/record-list/utils/mergeRecordListChanges';

export const updateAffectedRecordListRows = async ({
  client,
  observableQuery,
  objectMetadataItem,
  objectMetadataItems,
  affectedIdsByColumn,
}: {
  client: ApolloClient;
  observableQuery: Pick<
    ObservableQuery<RecordGqlOperationFindManyResult>,
    'query' | 'variables'
  >;
  objectMetadataItem: Pick<OrderByObjectMetadataItem, 'fields'> & {
    namePlural: string;
  };
  objectMetadataItems: OrderByObjectMetadataItem[];
  affectedIdsByColumn: ReadonlyMap<string, Set<string>>;
}) => {
  const { query: listQuery, variables: listQueryVariables } = observableQuery;
  const { namePlural } = objectMetadataItem;
  const readLoadedEdges = () =>
    client.cache.readQuery<RecordGqlOperationFindManyResult>({
      query: listQuery,
      variables: listQueryVariables,
    })?.[namePlural]?.edges;

  if (affectedIdsByColumn.size === 0 || !isDefined(readLoadedEdges())) {
    return;
  }

  const affectedRowFilters: RecordGqlOperationFilter[] = [
    ...affectedIdsByColumn,
  ].map(([column, affectedIds]) => ({
    [column]: { in: [...affectedIds] },
  }));
  const matchingAffectedRowsFilter = combineFilters([
    listQueryVariables.filter ?? {},
    { or: affectedRowFilters },
  ]);
  const affectedRowIdCount =
    affectedIdsByColumn.size === 1
      ? affectedIdsByColumn.get('id')?.size
      : undefined;
  const getMaxMatchingEdgeCount = () =>
    affectedRowIdCount ??
    Math.max(
      readLoadedEdges()?.length ?? 0,
      listQueryVariables.limit ?? QUERY_DEFAULT_LIMIT_RECORDS,
    );
  const matchingEdges: RecordGqlEdge[] = [];
  let previousPageEndCursor: string | undefined;
  let hasMoreMatchingEdges = true;

  while (
    hasMoreMatchingEdges &&
    matchingEdges.length < getMaxMatchingEdgeCount()
  ) {
    const { data } = await client.query<RecordGqlOperationFindManyResult>({
      query: listQuery,
      variables: {
        ...listQueryVariables,
        filter: matchingAffectedRowsFilter,
        lastCursor: previousPageEndCursor,
        limit: Math.min(
          QUERY_MAX_RECORDS,
          getMaxMatchingEdgeCount() - matchingEdges.length,
        ),
      },
      fetchPolicy: 'no-cache',
    });

    const matchingPage = data?.[namePlural];

    if (
      !isDefined(matchingPage?.edges) ||
      !isDefined(matchingPage.pageInfo?.hasNextPage)
    ) {
      captureMessage(
        doNotTranslate('Missing page while checking list membership'),
        'warning',
      );
      return;
    }

    const { hasNextPage, endCursor } = matchingPage.pageInfo;

    if (
      hasNextPage &&
      (!isNonEmptyString(endCursor) ||
        endCursor === previousPageEndCursor ||
        !isNonEmptyArray(matchingPage.edges))
    ) {
      captureMessage(
        doNotTranslate('List membership query did not advance'),
        'warning',
      );
      return;
    }

    matchingEdges.push(...matchingPage.edges);
    hasMoreMatchingEdges = hasNextPage;
    previousPageEndCursor = endCursor;
  }

  client.cache.updateQuery<RecordGqlOperationFindManyResult>(
    { query: listQuery, variables: listQueryVariables },
    (cachedData) => {
      const loadedConnection = cachedData?.[namePlural];

      if (!isDefined(loadedConnection)) {
        return;
      }

      return {
        [namePlural]: mergeRecordListChanges({
          loadedConnection,
          matchingEdges,
          hasMoreMatchingEdges,
          affectedIdsByColumn,
          orderBy: listQueryVariables.orderBy ?? [],
          objectMetadataItem,
          objectMetadataItems,
        }),
      };
    },
  );
};
