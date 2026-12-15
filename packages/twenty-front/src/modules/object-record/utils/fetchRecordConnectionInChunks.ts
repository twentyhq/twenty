import { isNonEmptyString } from '@sniptt/guards';
import uniqBy from 'lodash.uniqby';
import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type RecordGqlConnectionEdgesRequired } from '@/object-record/graphql/types/RecordGqlConnectionEdgesRequired';
import { type RecordGqlEdge } from '@/object-record/graphql/types/RecordGqlEdge';

export const fetchRecordConnectionInChunks = async ({
  recordCount,
  lastCursor,
  fetchChunk,
}: {
  recordCount: number;
  lastCursor?: string;
  fetchChunk: (params: {
    limit: number;
    lastCursor?: string;
  }) => Promise<RecordGqlConnectionEdgesRequired | undefined>;
}) => {
  const edges: RecordGqlEdge[] = [];
  let cursor = lastCursor;
  let firstPageInfo: RecordGqlConnectionEdgesRequired['pageInfo'];

  while (edges.length < recordCount) {
    const chunk = await fetchChunk({
      limit: Math.min(recordCount - edges.length, QUERY_MAX_RECORDS),
      lastCursor: cursor,
    });

    if (!isDefined(chunk)) {
      return undefined;
    }

    firstPageInfo ??= chunk.pageInfo;
    edges.push(...chunk.edges);

    if (!chunk.pageInfo?.hasNextPage || edges.length >= recordCount) {
      return {
        ...chunk,
        edges: uniqBy(edges, ({ node }) => node.id),
        pageInfo: {
          ...chunk.pageInfo,
          startCursor: firstPageInfo?.startCursor,
          hasPreviousPage: firstPageInfo?.hasPreviousPage,
        },
      };
    }

    const { endCursor } = chunk.pageInfo;

    if (
      !isNonEmptyString(endCursor) ||
      endCursor === cursor ||
      !isNonEmptyArray(chunk.edges)
    ) {
      return undefined;
    }

    cursor = endCursor;
  }
};
