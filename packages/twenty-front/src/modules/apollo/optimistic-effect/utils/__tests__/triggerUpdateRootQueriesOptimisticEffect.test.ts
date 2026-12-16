import { gql, InMemoryCache } from '@apollo/client';

import { triggerUpdateRootQueriesOptimisticEffect } from '@/apollo/optimistic-effect/utils/triggerUpdateRootQueriesOptimisticEffect';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';

const objectMetadataItems = getTestEnrichedObjectMetadataItemsMock();

const personObjectMetadataItem = objectMetadataItems.find(
  ({ nameSingular }) => nameSingular === 'person',
)!;

const PERSON_ID = '20202020-2d40-4e49-8df4-9c6a049190ef';
const OTHER_PERSON_ID = '20202020-0000-4000-8000-000000000001';
const OPPORTUNITY_ID = '20202020-83f4-4c4f-95c1-b7be9f2d36d1';

const PEOPLE_QUERY = gql`
  query People($filter: PersonFilterInput) {
    people(filter: $filter) {
      __typename
      edges {
        __typename
        node {
          __typename
          id
        }
        cursor
      }
      totalCount
    }
  }
`;

const PEOPLE_QUERY_VARIABLES = {
  filter: {
    pointOfContactForOpportunities: { id: { eq: OPPORTUNITY_ID } },
    city: { eq: 'Paris' },
  },
};

const buildCacheWithPersonInList = () => {
  const cache = new InMemoryCache();

  cache.writeQuery({
    query: PEOPLE_QUERY,
    variables: PEOPLE_QUERY_VARIABLES,
    data: {
      people: {
        __typename: 'PersonConnection',
        edges: [
          {
            __typename: 'PersonEdge',
            node: { __typename: 'Person', id: PERSON_ID },
            cursor: '',
          },
        ],
        totalCount: 1,
      },
    },
  });

  return cache;
};

const readCachedPeople = (cache: InMemoryCache) => {
  const result = cache.readQuery<{
    people: { edges: { node: { id: string } }[]; totalCount: number };
  }>({ query: PEOPLE_QUERY, variables: PEOPLE_QUERY_VARIABLES });

  return {
    peopleIds: result?.people.edges.map(({ node }) => node.id),
    totalCount: result?.people.totalCount,
  };
};

describe('triggerUpdateRootQueriesOptimisticEffect', () => {
  it('preserves list membership when an update omits a relation unless another filter fails', () => {
    const cache = buildCacheWithPersonInList();

    triggerUpdateRootQueriesOptimisticEffect({
      cache,
      objectMetadataItem: personObjectMetadataItem,
      objectMetadataItems,
      updatedRecords: [PERSON_ID, OTHER_PERSON_ID].map((id) => ({
        __typename: 'Person',
        id,
        city: 'Paris',
        jobTitle: 'CTO',
      })),
    });

    expect(readCachedPeople(cache)).toEqual({
      peopleIds: [PERSON_ID],
      totalCount: 1,
    });

    triggerUpdateRootQueriesOptimisticEffect({
      cache,
      objectMetadataItem: personObjectMetadataItem,
      objectMetadataItems,
      updatedRecords: [{ __typename: 'Person', id: PERSON_ID, city: 'London' }],
    });

    expect(readCachedPeople(cache)).toEqual({
      peopleIds: [],
      totalCount: 0,
    });
  });
});
