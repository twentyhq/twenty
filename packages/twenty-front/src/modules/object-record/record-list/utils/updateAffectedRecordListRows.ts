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
  idsByColumn,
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
  idsByColumn: ReadonlyMap<string, Set<string>>;
}) => {
  const { query, variables } = observableQuery;
  const { namePlural } = objectMetadataItem;
  const readLoadedEdges = () =>
    client.cache.readQuery<RecordGqlOperationFindManyResult>({
      query,
      variables,
    })?.[namePlural]?.edges;

  if (idsByColumn.size === 0 || !isDefined(readLoadedEdges())) {
    return;
  }

  const affected: RecordGqlOperationFilter[] = [...idsByColumn].map(
    ([column, ids]) => ({
      [column]: { in: [...ids] },
    }),
  );
  const filter = combineFilters([variables.filter ?? {}, { or: affected }]);
  const affectedRowCount =
    idsByColumn.size === 1 ? idsByColumn.get('id')?.size : undefined;
  const getWindowSize = () =>
    affectedRowCount ??
    Math.max(
      readLoadedEdges()?.length ?? 0,
      variables.limit ?? QUERY_DEFAULT_LIMIT_RECORDS,
    );
  const matches: RecordGqlEdge[] = [];
  let lastCursor: string | undefined;
  let hasMoreMatches = true;

  while (hasMoreMatches && matches.length < getWindowSize()) {
    const { data } = await client.query<RecordGqlOperationFindManyResult>({
      query,
      variables: {
        ...variables,
        filter,
        lastCursor,
        limit: Math.min(QUERY_MAX_RECORDS, getWindowSize() - matches.length),
      },
      fetchPolicy: 'no-cache',
    });

    const page = data?.[namePlural];

    if (!isDefined(page?.edges) || !isDefined(page.pageInfo?.hasNextPage)) {
      captureMessage(
        doNotTranslate('Missing page while checking list membership'),
        'warning',
      );
      return;
    }

    const { hasNextPage, endCursor } = page.pageInfo;

    if (
      hasNextPage &&
      (!isNonEmptyString(endCursor) ||
        endCursor === lastCursor ||
        !isNonEmptyArray(page.edges))
    ) {
      captureMessage(
        doNotTranslate('List membership query did not advance'),
        'warning',
      );
      return;
    }

    matches.push(...page.edges);
    hasMoreMatches = hasNextPage;
    lastCursor = endCursor;
  }

  client.cache.updateQuery<RecordGqlOperationFindManyResult>(
    { query, variables },
    (data) => {
      const connection = data?.[namePlural];

      if (!isDefined(connection)) {
        return;
      }

      return {
        [namePlural]: mergeRecordListChanges({
          connection,
          matches,
          hasMoreMatches,
          idsByColumn,
          orderBy: variables.orderBy ?? [],
          objectMetadataItem,
          objectMetadataItems,
        }),
      };
    },
  );
};
