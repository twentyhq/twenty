import { isReference } from '@apollo/client';
import { type RecordGqlOperationOrderBy } from 'twenty-shared/types';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { type OrderByObjectMetadataItem } from '@/apollo/optimistic-effect/types/OrderByObjectMetadataItem';
import { buildSortedConnectionEdges } from '@/apollo/optimistic-effect/utils/buildSortedConnectionEdges';
import { type RecordGqlConnectionEdgesRequired } from '@/object-record/graphql/types/RecordGqlConnectionEdgesRequired';
import { type RecordGqlEdge } from '@/object-record/graphql/types/RecordGqlEdge';

export const mergeRecordListChanges = ({
  connection,
  matches,
  hasMoreMatches,
  idsByColumn,
  orderBy,
  objectMetadataItem,
  objectMetadataItems,
}: {
  connection: RecordGqlConnectionEdgesRequired;
  matches: RecordGqlEdge[];
  hasMoreMatches: boolean;
  idsByColumn: ReadonlyMap<string, Set<string>>;
  orderBy: RecordGqlOperationOrderBy;
  objectMetadataItem: Pick<OrderByObjectMetadataItem, 'fields'>;
  objectMetadataItems: OrderByObjectMetadataItem[];
}) => {
  const columns = [...idsByColumn];
  const matchedIds = new Set(matches.map(({ node }) => node.id));
  const inRange = buildSortedConnectionEdges({
    currentEdges: connection.edges.filter(
      ({ node }) =>
        !matchedIds.has(node.id) &&
        !columns.some(([column, ids]) => ids.has(node[column])),
    ),
    newEntries: matches.map((edge) => ({ edge, record: edge.node })),
    loadedBoundary: connection.pageInfo?.hasNextPage
      ? connection.edges.at(-1)
      : undefined,
    orderBy: isNonEmptyArray(matches)
      ? [...orderBy, { id: 'AscNullsLast' }]
      : undefined,
    readField: ({ fieldName, from }) =>
      isReference(from) ? undefined : from[fieldName],
    objectMetadataItem,
    objectMetadataItems,
  });
  const edges = hasMoreMatches ? inRange.slice(0, matches.length) : inRange;

  return {
    ...connection,
    edges,
    pageInfo: {
      ...connection.pageInfo,
      hasNextPage: hasMoreMatches || connection.pageInfo?.hasNextPage,
      startCursor: edges[0]?.cursor ?? connection.pageInfo?.startCursor,
      endCursor: edges.at(-1)?.cursor ?? connection.pageInfo?.endCursor,
    },
  };
};
