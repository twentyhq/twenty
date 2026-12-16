import { isReference } from '@apollo/client';
import { type RecordGqlOperationOrderBy } from 'twenty-shared/types';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { type OrderByObjectMetadataItem } from '@/apollo/optimistic-effect/types/OrderByObjectMetadataItem';
import { buildSortedConnectionEdges } from '@/apollo/optimistic-effect/utils/buildSortedConnectionEdges';
import { type RecordGqlConnectionEdgesRequired } from '@/object-record/graphql/types/RecordGqlConnectionEdgesRequired';
import { type RecordGqlEdge } from '@/object-record/graphql/types/RecordGqlEdge';

export const mergeRecordListChanges = ({
  loadedConnection,
  matchingEdges,
  hasMoreMatchingEdges,
  affectedIdsByColumn,
  orderBy,
  objectMetadataItem,
  objectMetadataItems,
}: {
  loadedConnection: RecordGqlConnectionEdgesRequired;
  matchingEdges: RecordGqlEdge[];
  hasMoreMatchingEdges: boolean;
  affectedIdsByColumn: ReadonlyMap<string, Set<string>>;
  orderBy: RecordGqlOperationOrderBy;
  objectMetadataItem: Pick<OrderByObjectMetadataItem, 'fields'>;
  objectMetadataItems: OrderByObjectMetadataItem[];
}) => {
  const matchingIds = new Set(matchingEdges.map(({ node }) => node.id));
  const affectedColumnsWithIds = [...affectedIdsByColumn];
  const unaffectedEdges = loadedConnection.edges.filter(
    ({ node }) =>
      !matchingIds.has(node.id) &&
      !affectedColumnsWithIds.some(([column, affectedIds]) =>
        affectedIds.has(node[column]),
      ),
  );
  const mergedEdges = buildSortedConnectionEdges({
    currentEdges: unaffectedEdges,
    newEntries: matchingEdges.map((edge) => ({ edge, record: edge.node })),
    lastLoadedEdge: loadedConnection.pageInfo?.hasNextPage
      ? loadedConnection.edges.at(-1)
      : undefined,
    orderBy: isNonEmptyArray(matchingEdges)
      ? [...orderBy, { id: 'AscNullsLast' }]
      : undefined,
    readField: ({ fieldName, from }) =>
      isReference(from) ? undefined : from[fieldName],
    objectMetadataItem,
    objectMetadataItems,
  });
  const nextEdges = hasMoreMatchingEdges
    ? mergedEdges.slice(0, matchingEdges.length)
    : mergedEdges;

  return {
    ...loadedConnection,
    edges: nextEdges,
    pageInfo: {
      ...loadedConnection.pageInfo,
      hasNextPage:
        hasMoreMatchingEdges || loadedConnection.pageInfo?.hasNextPage,
      startCursor:
        nextEdges[0]?.cursor ?? loadedConnection.pageInfo?.startCursor,
      endCursor:
        nextEdges.at(-1)?.cursor ?? loadedConnection.pageInfo?.endCursor,
    },
  };
};
