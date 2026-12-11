import {
  type ApolloClient,
  type DocumentNode,
  type OperationVariables,
} from '@apollo/client';
import { isNonEmptyString } from '@sniptt/guards';
import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { type RecordGqlConnectionEdgesRequired } from '@/object-record/graphql/types/RecordGqlConnectionEdgesRequired';
import { type RecordGqlOperationFindManyResult } from '@/object-record/graphql/types/RecordGqlOperationFindManyResult';
import { filterUniqueRecordEdgesByCursor } from '@/object-record/utils/filterUniqueRecordEdgesByCursor';

type FetchRecordConnectionInChunksArgs = {
  apolloClient: Pick<ApolloClient, 'query'>;
  query: DocumentNode;
  variables: OperationVariables;
  objectMetadataNamePlural: string;
  recordCount: number;
};

export const fetchRecordConnectionInChunks = async ({
  apolloClient,
  query,
  variables,
  objectMetadataNamePlural,
  recordCount,
}: FetchRecordConnectionInChunksArgs): Promise<
  RecordGqlConnectionEdgesRequired | undefined
> => {
  const { data } = await apolloClient.query<RecordGqlOperationFindManyResult>({
    query,
    variables: {
      ...variables,
      limit: Math.min(recordCount, QUERY_MAX_RECORDS),
    },
    fetchPolicy: 'no-cache',
  });

  const recordConnection = data?.[objectMetadataNamePlural];

  if (!isDefined(recordConnection)) {
    return undefined;
  }

  const remainingRecordCount = recordCount - recordConnection.edges.length;
  const endCursor = recordConnection.pageInfo?.endCursor;

  if (
    remainingRecordCount <= 0 ||
    recordConnection.pageInfo?.hasNextPage !== true ||
    !isNonEmptyString(endCursor)
  ) {
    return recordConnection;
  }

  const followingRecordConnection = await fetchRecordConnectionInChunks({
    apolloClient,
    query,
    variables: { ...variables, lastCursor: endCursor },
    objectMetadataNamePlural,
    recordCount: remainingRecordCount,
  });

  if (!isDefined(followingRecordConnection)) {
    return recordConnection;
  }

  return {
    ...followingRecordConnection,
    edges: filterUniqueRecordEdgesByCursor([
      ...recordConnection.edges,
      ...followingRecordConnection.edges,
    ]),
  };
};
