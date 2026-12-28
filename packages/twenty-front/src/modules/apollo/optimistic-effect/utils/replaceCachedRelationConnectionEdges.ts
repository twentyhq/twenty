import { isCachedRelationConnectionComplete } from '@/apollo/optimistic-effect/utils/isCachedRelationConnectionComplete';
import { type RecordGqlRefConnection } from '@/object-record/cache/types/RecordGqlRefConnection';
import { type RecordGqlRefEdge } from '@/object-record/cache/types/RecordGqlRefEdge';

export const replaceCachedRelationConnectionEdges = ({
  connection,
  edges,
}: {
  connection: RecordGqlRefConnection;
  edges: RecordGqlRefEdge[];
}): RecordGqlRefConnection => ({
  ...connection,
  edges,
  ...(!isCachedRelationConnectionComplete(connection) && {
    pageInfo: { ...connection.pageInfo, hasNextPage: true },
  }),
});
