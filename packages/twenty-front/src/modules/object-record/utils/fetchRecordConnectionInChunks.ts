import { isNonEmptyString } from '@sniptt/guards';
import uniqBy from 'lodash.uniqby';
import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { type RecordGqlConnectionEdgesRequired } from '@/object-record/graphql/types/RecordGqlConnectionEdgesRequired';

type FetchRecordConnectionInChunksArgs = {
  fetchRecordConnectionChunk: (chunk: {
    limit: number;
    lastCursor?: string;
  }) => Promise<RecordGqlConnectionEdgesRequired | undefined>;
  recordCount: number;
  lastCursor?: string;
};

export const fetchRecordConnectionInChunks = async ({
  fetchRecordConnectionChunk,
  recordCount,
  lastCursor,
}: FetchRecordConnectionInChunksArgs): Promise<
  RecordGqlConnectionEdgesRequired | undefined
> => {
  const recordConnection = await fetchRecordConnectionChunk({
    limit: Math.min(recordCount, QUERY_MAX_RECORDS),
    lastCursor,
  });

  if (!isDefined(recordConnection)) {
    return undefined;
  }

  const remainingRecordCount = recordCount - recordConnection.edges.length;
  const endCursor = recordConnection.pageInfo?.endCursor;

  if (
    remainingRecordCount <= 0 ||
    !recordConnection.pageInfo?.hasNextPage ||
    !isNonEmptyString(endCursor)
  ) {
    return recordConnection;
  }

  const followingRecordConnection = await fetchRecordConnectionInChunks({
    fetchRecordConnectionChunk,
    recordCount: remainingRecordCount,
    lastCursor: endCursor,
  });

  if (!isDefined(followingRecordConnection)) {
    return undefined;
  }

  return {
    ...followingRecordConnection,
    edges: uniqBy(
      [...recordConnection.edges, ...followingRecordConnection.edges],
      ({ node }) => node.id,
    ),
    pageInfo: {
      ...followingRecordConnection.pageInfo,
      startCursor: recordConnection.pageInfo?.startCursor,
      hasPreviousPage: recordConnection.pageInfo?.hasPreviousPage,
    },
  };
};
