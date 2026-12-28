import { isCachedRelationConnectionKnownToBeComplete } from '@/apollo/optimistic-effect/utils/isCachedRelationConnectionKnownToBeComplete';
import { type RecordGqlRefConnection } from '@/object-record/cache/types/RecordGqlRefConnection';
import { type RecordGqlRefEdge } from '@/object-record/cache/types/RecordGqlRefEdge';

export const replaceCachedRelationEdgesAndPreserveIncompleteness = ({
  cachedRelationConnection,
  nextEdges,
}: {
  cachedRelationConnection: RecordGqlRefConnection;
  nextEdges: RecordGqlRefEdge[];
}): RecordGqlRefConnection => ({
  ...cachedRelationConnection,
  edges: nextEdges,
  ...(!isCachedRelationConnectionKnownToBeComplete(
    cachedRelationConnection,
  ) && {
    pageInfo: { ...cachedRelationConnection.pageInfo, hasNextPage: true },
  }),
});
