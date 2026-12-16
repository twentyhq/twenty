import { gql, InMemoryCache } from '@apollo/client';

import { triggerUpdateRootQueriesOptimisticEffect } from '@/apollo/optimistic-effect/utils/triggerUpdateRootQueriesOptimisticEffect';
import { generateMockRecordConnection } from '~/testing/utils/generateMockRecordConnection';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';

const CACHED_PERSON_IDS = [
  '20202020-2d40-4e49-8df4-9c6a049190ef',
  '20202020-0000-4000-8000-000000000001',
];
const OTHER_PERSON_ID = '20202020-0000-4000-8000-000000000002';
const OPPORTUNITY_ID = '20202020-83f4-4c4f-95c1-b7be9f2d36d1';

const peopleQuery = {
  query: gql`
    query People($filter: PersonFilterInput) {
      people(filter: $filter) {
        edges {
          node {
            id
          }
        }
        totalCount
      }
      peopleGroupBy(filter: $filter, groupBy: [{ jobTitle: true }]) {
        groupByDimensionValues
        edges {
          node {
            id
          }
        }
        totalCount
      }
    }
  `,
  variables: {
    filter: {
      pointOfContactForOpportunities: { id: { eq: OPPORTUNITY_ID } },
      city: { eq: 'Paris' },
    },
  },
};

describe('triggerUpdateRootQueriesOptimisticEffect', () => {
  it.each<{
    operation: 'update' | 'detach';
    city: string;
    expectedIds: string[];
  }>([
    { operation: 'update', city: 'Paris', expectedIds: CACHED_PERSON_IDS },
    { operation: 'update', city: 'London', expectedIds: [] },
    { operation: 'detach', city: 'Paris', expectedIds: [] },
  ])(
    'checks list and group membership on $operation with city $city and an omitted relation',
    ({ operation, city, expectedIds }) => {
      const cache = new InMemoryCache();
      const people = generateMockRecordConnection({
        objectNameSingular: 'person',
        records: CACHED_PERSON_IDS.map((id) => ({ id })),
      });

      cache.writeQuery({
        ...peopleQuery,
        data: {
          people,
          peopleGroupBy: [
            {
              ...people,
              __typename: 'PersonGroupByConnection',
              groupByDimensionValues: ['CTO'],
            },
          ],
        },
      });

      triggerUpdateRootQueriesOptimisticEffect({
        cache,
        operation,
        objectMetadataItem: getMockObjectMetadataItemOrThrow('person'),
        objectMetadataItems: getTestEnrichedObjectMetadataItemsMock(),
        updatedRecords: [...CACHED_PERSON_IDS, OTHER_PERSON_ID].map((id) => ({
          __typename: 'Person',
          id,
          city,
          jobTitle: 'CTO',
        })),
      });

      const expectedConnection = {
        edges: expectedIds.map((id) => ({ node: { id } })),
        totalCount: expectedIds.length,
      };

      expect(cache.readQuery(peopleQuery)).toMatchObject({
        people: expectedConnection,
        peopleGroupBy: [expectedConnection],
      });
    },
  );
});
