import { type ApolloClient, type ObservableQuery } from '@apollo/client';
import { isDefined } from 'twenty-shared/utils';

import { type OrderByObjectMetadataItem } from '@/apollo/optimistic-effect/types/OrderByObjectMetadataItem';
import { type RecordGqlOperationFindManyResult } from '@/object-record/graphql/types/RecordGqlOperationFindManyResult';
import { fetchMatchingAffectedRows } from '@/object-record/record-list/utils/fetchMatchingAffectedRows';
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

  if (affectedIdsByColumn.size === 0) {
    return;
  }

  const cachedList = client.cache.readQuery<RecordGqlOperationFindManyResult>({
    query: listQuery,
    variables: listQueryVariables,
  });

  if (!isDefined(cachedList?.[namePlural]?.edges)) {
    return;
  }

  const matchingAffectedRows = await fetchMatchingAffectedRows({
    client,
    listQuery,
    listQueryVariables,
    namePlural,
    affectedIdsByColumn,
  });

  if (!isDefined(matchingAffectedRows)) {
    return;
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
          matchingEdges: matchingAffectedRows.matchingEdges,
          hasMoreMatchingEdges: matchingAffectedRows.hasMoreMatchingEdges,
          affectedIdsByColumn,
          orderBy: listQueryVariables.orderBy ?? [],
          objectMetadataItem,
          objectMetadataItems,
        }),
      };
    },
  );
};
