import { InMemoryCache } from '@apollo/client';
import { renderHook } from '@testing-library/react';
import { print } from 'graphql';

import { useLazyFindManyRecordsWithOffset } from '@/object-record/hooks/useLazyFindManyRecordsWithOffset';
import { generateFindManyRecordsQuery } from '@/object-record/utils/generateFindManyRecordsQuery';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { generateMockRecordConnection } from '~/testing/utils/generateMockRecordConnection';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';

jest.mock(
  '@/object-record/record-field/hooks/useRelevantRecordsGqlFields',
  () => ({
    useRelevantRecordsGqlFields: () => ({ id: true }),
  }),
);

jest.mock(
  '@/object-record/record-index/hooks/useFindManyRecordIndexTableParams',
  () => ({
    useFindManyRecordIndexTableParams: () => ({}),
  }),
);

describe('useLazyFindManyRecordsWithOffset', () => {
  it.each([0, 1])(
    'loads offset %i without requesting a count or overwriting a newer one',
    async (offset) => {
      const queryParams = {
        objectMetadataItem: getMockObjectMetadataItemOrThrow('person'),
        objectMetadataItems: getTestEnrichedObjectMetadataItemsMock(),
        objectPermissionsByObjectMetadataId: {},
        recordGqlFields: { id: true } as const,
      };
      const firstPage = {
        query: generateFindManyRecordsQuery(queryParams).query,
        variables: { limit: 1 },
      };
      const offsetQuery = generateFindManyRecordsQuery({
        ...queryParams,
        includeTotalCount: false,
      }).query;

      expect(print(offsetQuery)).not.toContain('totalCount');

      const cache = new InMemoryCache();
      const firstPageConnection = generateMockRecordConnection({
        objectNameSingular: 'person',
        records: [{ id: 'first-person' }],
      });
      const { edges, pageInfo, __typename } = generateMockRecordConnection({
        objectNameSingular: 'person',
        records: [{ id: 'visible-person' }],
      });
      cache.writeQuery({
        ...firstPage,
        data: { people: { ...firstPageConnection, totalCount: 100 } },
      });

      const { result } = renderHook(
        () =>
          useLazyFindManyRecordsWithOffset({ objectNameSingular: 'person' }),
        {
          wrapper: getJestMetadataAndApolloMocksWrapper({
            cache,
            apolloMocks: [
              {
                request: {
                  query: offsetQuery,
                  variables: { limit: 1, offset },
                },
                result: { data: { people: { edges, pageInfo, __typename } } },
              },
            ],
          }),
        },
      );

      const nextPage = result.current.findManyRecordsLazyWithOffset(1, offset);
      cache.writeQuery({
        ...firstPage,
        data: { people: { ...firstPageConnection, totalCount: 101 } },
      });

      expect((await nextPage).records).toEqual([
        { __typename: 'Person', id: 'visible-person' },
      ]);
      expect(
        cache.readQuery<{ people: { totalCount: number } }>(firstPage)?.people
          .totalCount,
      ).toBe(101);
    },
  );
});
