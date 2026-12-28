import { isCachedRelationConnectionComplete } from '@/apollo/optimistic-effect/utils/isCachedRelationConnectionComplete';
import { replaceCachedRelationConnectionEdges } from '@/apollo/optimistic-effect/utils/replaceCachedRelationConnectionEdges';
import { type RecordGqlRefEdge } from '@/object-record/cache/types/RecordGqlRefEdge';
import {
  GROUP_BY_MAX_RECORDS_FROM_RELATION,
  QUERY_MAX_RECORDS_FROM_RELATION,
} from 'twenty-shared/constants';

const createEdges = (length: number): RecordGqlRefEdge[] =>
  Array.from({ length }, (_, index) => ({
    __typename: 'PersonEdge',
    node: { __ref: `Person:${index}` },
    cursor: '',
  }));

describe('replaceCachedRelationConnectionEdges', () => {
  it.each([
    { loaded: 3, isComplete: true },
    { loaded: GROUP_BY_MAX_RECORDS_FROM_RELATION, isComplete: false },
    { loaded: QUERY_MAX_RECORDS_FROM_RELATION, isComplete: false },
  ])(
    'keeps completeness $isComplete after changing one of $loaded loaded records',
    ({ loaded, isComplete }) => {
      const connection = {
        __typename: 'PersonConnection',
        edges: createEdges(loaded),
      };

      expect(isCachedRelationConnectionComplete(connection)).toBe(isComplete);

      for (const length of [loaded - 1, loaded + 1]) {
        expect(
          isCachedRelationConnectionComplete(
            replaceCachedRelationConnectionEdges({
              connection,
              edges: createEdges(length),
            }),
          ),
        ).toBe(isComplete);
      }
    },
  );
});
