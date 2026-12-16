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
  observableQuery: ObservableQuery<RecordGqlOperationFindManyResult>;
  objectMetadataItem: Pick<OrderByObjectMetadataItem, 'fields'> & {
    namePlural: string;
  };
  objectMetadataItems: OrderByObjectMetadataItem[];
  idsByColumn: ReadonlyMap<string, Set<string>>;
}) => {
  const { query, variables } = observableQuery;
  const { namePlural } = objectMetadataItem;
  const current = observableQuery.getCurrentResult().data?.[namePlural];

  if (!isDefined(current?.edges) || idsByColumn.size === 0) {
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
  let windowSize =
    affectedRowCount ??
    Math.max(
      current.edges.length,
      variables.limit ?? QUERY_DEFAULT_LIMIT_RECORDS,
    );
  const matches: RecordGqlEdge[] = [];
  let lastCursor: string | undefined;
  let hasMoreMatches = false;

  do {
    const { data } = await client.query<RecordGqlOperationFindManyResult>({
      query,
      variables: {
        ...variables,
        filter,
        lastCursor,
        limit: Math.min(QUERY_MAX_RECORDS, windowSize - matches.length),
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

    matches.push(...page.edges);
    hasMoreMatches = page.pageInfo.hasNextPage;

    const { endCursor } = page.pageInfo;

    if (
      hasMoreMatches &&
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

    if (hasMoreMatches && !isDefined(affectedRowCount)) {
      const latest = client.cache.readQuery<RecordGqlOperationFindManyResult>({
        query,
        variables,
      });

      windowSize = Math.max(
        windowSize,
        latest?.[namePlural]?.edges.length ?? 0,
      );
    }

    lastCursor = endCursor;
  } while (hasMoreMatches && matches.length < windowSize);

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
