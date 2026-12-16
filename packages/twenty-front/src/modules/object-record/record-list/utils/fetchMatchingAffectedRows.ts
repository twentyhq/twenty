import { type ApolloClient, type ObservableQuery } from '@apollo/client';
import { captureMessage } from '@sentry/react';
import { isNonEmptyString } from '@sniptt/guards';
import {
  QUERY_DEFAULT_LIMIT_RECORDS,
  QUERY_MAX_RECORDS,
} from 'twenty-shared/constants';
import { doNotTranslate } from 'twenty-shared/i18n';
import { type RecordGqlOperationFilter } from 'twenty-shared/types';
import {
  combineFilters,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';

import { type RecordGqlEdge } from '@/object-record/graphql/types/RecordGqlEdge';
import { type RecordGqlOperationFindManyResult } from '@/object-record/graphql/types/RecordGqlOperationFindManyResult';

type ListObservableQuery = ObservableQuery<RecordGqlOperationFindManyResult>;

export const fetchMatchingAffectedRows = async ({
  client,
  listQuery,
  listQueryVariables,
  namePlural,
  affectedIdsByColumn,
}: {
  client: ApolloClient;
  listQuery: ListObservableQuery['query'];
  listQueryVariables: ListObservableQuery['variables'];
  namePlural: string;
  affectedIdsByColumn: ReadonlyMap<string, Set<string>>;
}) => {
  const affectedRowFilters: RecordGqlOperationFilter[] = [
    ...affectedIdsByColumn,
  ].map(([column, affectedIds]) => ({
    [column]: { in: [...affectedIds] },
  }));
  const matchingAffectedRowsFilter = combineFilters([
    listQueryVariables.filter ?? {},
    { or: affectedRowFilters },
  ]);
  const readLoadedRowCount = () =>
    client.cache.readQuery<RecordGqlOperationFindManyResult>({
      query: listQuery,
      variables: listQueryVariables,
    })?.[namePlural]?.edges.length ?? 0;
  const getMaxMatchingEdgeCount = () =>
    Math.max(
      readLoadedRowCount(),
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

  return { matchingEdges, hasMoreMatchingEdges };
};
