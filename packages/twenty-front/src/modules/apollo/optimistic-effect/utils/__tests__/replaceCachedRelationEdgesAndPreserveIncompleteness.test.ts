import { isCachedRelationConnectionKnownToBeComplete } from '@/apollo/optimistic-effect/utils/isCachedRelationConnectionKnownToBeComplete';
import { replaceCachedRelationEdgesAndPreserveIncompleteness } from '@/apollo/optimistic-effect/utils/replaceCachedRelationEdgesAndPreserveIncompleteness';
import { type RecordGqlRefEdge } from '@/object-record/cache/types/RecordGqlRefEdge';
import {
  GROUP_BY_MAX_RECORDS_FROM_RELATION,
  QUERY_MAX_RECORDS_FROM_RELATION,
} from 'twenty-shared/constants';

const createEdges = (edgeCount: number): RecordGqlRefEdge[] =>
  Array.from({ length: edgeCount }, (_, index) => ({
    __typename: 'PersonEdge',
    node: { __ref: `Person:${index}` },
    cursor: '',
  }));

describe('replaceCachedRelationEdgesAndPreserveIncompleteness', () => {
  it.each([
    { loadedEdgeCount: 3, isKnownToBeComplete: true },
    {
      loadedEdgeCount: GROUP_BY_MAX_RECORDS_FROM_RELATION,
      isKnownToBeComplete: false,
    },
    {
      loadedEdgeCount: QUERY_MAX_RECORDS_FROM_RELATION,
      isKnownToBeComplete: false,
    },
  ])(
    'keeps completeness $isKnownToBeComplete after changing one of $loadedEdgeCount loaded records',
    ({ loadedEdgeCount, isKnownToBeComplete }) => {
      const cachedRelationConnection = {
        __typename: 'PersonConnection',
        edges: createEdges(loadedEdgeCount),
      };

      expect(
        isCachedRelationConnectionKnownToBeComplete(cachedRelationConnection),
      ).toBe(isKnownToBeComplete);

      for (const nextEdgeCount of [loadedEdgeCount - 1, loadedEdgeCount + 1]) {
        expect(
          isCachedRelationConnectionKnownToBeComplete(
            replaceCachedRelationEdgesAndPreserveIncompleteness({
              cachedRelationConnection,
              nextEdges: createEdges(nextEdgeCount),
            }),
          ),
        ).toBe(isKnownToBeComplete);
      }
    },
  );
});
