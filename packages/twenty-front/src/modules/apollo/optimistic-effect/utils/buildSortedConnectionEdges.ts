import { sortCachedObjectEdges } from '@/apollo/optimistic-effect/utils/sortCachedObjectEdges';
import { type RecordGqlRefEdge } from '@/object-record/cache/types/RecordGqlRefEdge';
import { type RecordGqlEdge } from '@/object-record/graphql/types/RecordGqlEdge';
import { type RecordGqlNode } from '@/object-record/graphql/types/RecordGqlNode';
import { type RecordGqlOperationOrderBy } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

type SortOptions = Parameters<typeof sortCachedObjectEdges>[0];

type BuildSortedConnectionEdgesArgs<TEdge> = {
  currentEdges: readonly TEdge[];
  newEntries: readonly { edge: TEdge; record: RecordGqlNode }[];
  orderBy: RecordGqlOperationOrderBy | undefined;
  readField: SortOptions['readCacheField'];
  objectMetadataItem: SortOptions['objectMetadataItem'];
  objectMetadataItems: SortOptions['objectMetadataItems'];
  lastLoadedEdge?: TEdge;
};

export const buildSortedConnectionEdges = <
  TEdge extends RecordGqlRefEdge | RecordGqlEdge,
>({
  currentEdges,
  newEntries,
  orderBy,
  readField,
  objectMetadataItem,
  objectMetadataItems,
  lastLoadedEdge,
}: BuildSortedConnectionEdgesArgs<TEdge>): TEdge[] => {
  const firstEdges: TEdge[] = [];
  const lastEdges: TEdge[] = [];
  const sortableEdges: TEdge[] = [];

  for (const { edge, record } of newEntries) {
    if (record.position === 'first') {
      firstEdges.push(edge);
      continue;
    }

    if (record.position === 'last') {
      lastEdges.push(edge);
      continue;
    }

    sortableEdges.push(edge);
  }

  if (!isNonEmptyArray(orderBy)) {
    return [...firstEdges, ...sortableEdges, ...currentEdges, ...lastEdges];
  }

  const sorted = sortCachedObjectEdges({
    edges: [
      ...currentEdges,
      ...sortableEdges,
      ...(isDefined(lastLoadedEdge) ? [lastLoadedEdge] : []),
    ],
    orderBy,
    readCacheField: readField,
    objectMetadataItem,
    objectMetadataItems,
  });

  if (!isDefined(lastLoadedEdge)) {
    return [...firstEdges, ...sorted, ...lastEdges];
  }

  const lastLoadedEdgeIndex = sorted.lastIndexOf(lastLoadedEdge);
  const incoming = new Set(sortableEdges);
  const inRange = sorted.filter(
    (edge, index) =>
      index < lastLoadedEdgeIndex ||
      (index > lastLoadedEdgeIndex && !incoming.has(edge)),
  );

  return [...firstEdges, ...inRange, ...lastEdges];
};
