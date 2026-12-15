import { isNonEmptyString } from '@sniptt/guards';
import uniqBy from 'lodash.uniqby';
import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type RecordGqlConnection } from '@/object-record/graphql/types/RecordGqlConnection';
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
  let firstPageInfo: RecordGqlConnection['pageInfo'];

  while (edges.length < recordCount) {
    const chunk = await fetchChunk({
      limit: Math.min(recordCount - edges.length, QUERY_MAX_RECORDS),
      lastCursor: cursor,
    });

    const pageInfo: RecordGqlConnection['pageInfo'] = chunk?.pageInfo;

    if (!isDefined(chunk) || !isDefined(pageInfo)) {
      return undefined;
    }

    firstPageInfo ??= pageInfo;
    edges.push(...chunk.edges);

    if (!pageInfo.hasNextPage || edges.length >= recordCount) {
      return {
        ...chunk,
        edges: uniqBy(edges, ({ node }) => node.id),
        pageInfo: {
          ...pageInfo,
          startCursor: firstPageInfo.startCursor,
          hasPreviousPage: firstPageInfo.hasPreviousPage,
        },
      };
    }

    const { endCursor } = pageInfo;

    if (
      !isNonEmptyString(endCursor) ||
      endCursor === cursor ||
      !isNonEmptyArray(chunk.edges)
    ) {
      throw new Error(
        doNotTranslate('Record pagination did not advance during refetch'),
      );
    }

    cursor = endCursor;
  }
};
