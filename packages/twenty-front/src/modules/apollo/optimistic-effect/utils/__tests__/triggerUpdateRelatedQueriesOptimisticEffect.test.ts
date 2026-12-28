import { gql, InMemoryCache } from '@apollo/client';

import { triggerUpdateRecordOptimisticEffect } from '@/apollo/optimistic-effect/utils/triggerUpdateRecordOptimisticEffect';
import { triggerUpdateRelatedQueriesOptimisticEffect } from '@/apollo/optimistic-effect/utils/triggerUpdateRelatedQueriesOptimisticEffect';
import { trackLatestRecordUpdate } from '@/object-record/utils/trackLatestRecordUpdate';
import { generateMockRecordConnection } from '~/testing/utils/generateMockRecordConnection';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';

const objectMetadataItems = getTestEnrichedObjectMetadataItemsMock();
const companyId = 'company-1';
const updatedAt = '2026-01-01T00:00:00.000Z';
const person = {
  __typename: 'Person',
  id: 'person-1',
  companyId,
  updatedAt,
  city: 'Paris',
};

const companiesQuery = {
  query: gql`
    query Companies($filter: CompanyFilterInput) {
      companies(filter: $filter) {
        edges {
          node {
            id
            people {
              edges {
                node {
                  id
                  companyId
                  updatedAt
                  city
                }
              }
              totalCount
            }
          }
        }
        pageInfo {
          endCursor
          hasNextPage
        }
        totalCount
      }
    }
  `,
  variables: { filter: { people: { city: { eq: 'Paris' } } } },
};

describe('triggerUpdateRelatedQueriesOptimisticEffect', () => {
  it.each([
    { anotherMatch: false, totalCount: 1, remaining: 0 },
    { anotherMatch: true, totalCount: 2, remaining: 1 },
    { anotherMatch: false, totalCount: 2, remaining: 1 },
  ])(
    'rechecks the loaded company with another match $anotherMatch and $totalCount people',
    ({ anotherMatch, totalCount, remaining }) => {
      const cache = new InMemoryCache();
      const people = generateMockRecordConnection({
        objectNameSingular: 'person',
        records: anotherMatch
          ? [person, { ...person, id: 'person-2' }]
          : [person],
      });
      const pageInfo = { endCursor: 'server-cursor', hasNextPage: true };
      const companies = {
        __typename: 'CompanyConnection',
        edges: [
          {
            __typename: 'CompanyEdge',
            node: {
              __typename: 'Company',
              id: companyId,
              people: { ...people, totalCount },
            },
          },
        ],
        pageInfo,
        totalCount: 3,
      };
      cache.writeQuery({ ...companiesQuery, data: { companies } });
      cache.modify({
        id: cache.identify(person),
        fields: { city: () => 'London' },
      });
      const optimisticId = 'move';
      triggerUpdateRecordOptimisticEffect({
        cache,
        objectMetadataItems,
        objectMetadataItem: getMockObjectMetadataItemOrThrow('person'),
        currentRecord: person,
        updatedRecord: { ...person, city: 'London' },
        objectPermissionsByObjectMetadataId: {},
        upsertRecordsInStore: jest.fn(),
        optimisticId,
      });

      expect(
        cache.readQuery({ ...companiesQuery, optimistic: true }),
      ).toMatchObject({
        companies: {
          edges: remaining === 1 ? [{ node: { id: companyId } }] : [],
          totalCount: 2 + remaining,
          pageInfo,
        },
      });
      cache.removeOptimistic(optimisticId);
      expect(
        cache.readQuery({ ...companiesQuery, optimistic: true }),
      ).toMatchObject({
        companies: {
          edges: [{ node: { id: companyId } }],
          totalCount: 3,
          pageInfo,
        },
      });
    },
  );

  it('keeps a company whose loaded people did not match before the update', () => {
    const cache = new InMemoryCache();
    const outdatedPerson = { ...person, city: 'Rome' };
    const people = generateMockRecordConnection({
      objectNameSingular: 'person',
      records: [outdatedPerson],
    });
    const companies = {
      __typename: 'CompanyConnection',
      edges: [
        {
          __typename: 'CompanyEdge',
          node: { __typename: 'Company', id: companyId, people },
        },
      ],
      pageInfo: { endCursor: 'server-cursor', hasNextPage: false },
      totalCount: 1,
    };
    cache.writeQuery({ ...companiesQuery, data: { companies } });

    triggerUpdateRelatedQueriesOptimisticEffect({
      cache,
      objectMetadataItems,
      objectNameSingular: 'person',
      recordsBeforeUpdate: [outdatedPerson],
    });

    expect(cache.readQuery(companiesQuery)).toMatchObject({
      companies: { edges: [{ node: { id: companyId } }], totalCount: 1 },
    });
  });

  it('keeps a company while the move of its other matching person is not saved', () => {
    const cache = new InMemoryCache();
    const otherPerson = { ...person, id: 'person-2' };
    const people = generateMockRecordConnection({
      objectNameSingular: 'person',
      records: [
        { ...person, city: 'London' },
        { ...otherPerson, city: 'London' },
      ],
    });
    const companies = {
      __typename: 'CompanyConnection',
      edges: [
        {
          __typename: 'CompanyEdge',
          node: { __typename: 'Company', id: companyId, people },
        },
      ],
      pageInfo: { endCursor: 'server-cursor', hasNextPage: false },
      totalCount: 1,
    };
    cache.writeQuery({ ...companiesQuery, data: { companies } });
    const otherPersonUpdate = trackLatestRecordUpdate({
      recordId: otherPerson.id,
      recordBeforeUpdate: otherPerson,
    });

    triggerUpdateRelatedQueriesOptimisticEffect({
      cache,
      objectMetadataItems,
      objectNameSingular: 'person',
      recordsBeforeUpdate: [person],
    });
    expect(cache.readQuery(companiesQuery)).toMatchObject({
      companies: { edges: [{ node: { id: companyId } }], totalCount: 1 },
    });

    triggerUpdateRelatedQueriesOptimisticEffect({
      cache,
      objectMetadataItems,
      objectNameSingular: 'person',
      recordsBeforeUpdate: [otherPerson],
    });
    otherPersonUpdate.settle();
    expect(cache.readQuery(companiesQuery)).toMatchObject({
      companies: { edges: [], totalCount: 0 },
    });
  });

  it('updates people filtered by their company without loading the inverse relation', () => {
    const cache = new InMemoryCache();
    const query = {
      query: gql`
        query People($filter: PersonFilterInput) {
          people(filter: $filter) {
            edges {
              node {
                id
                companyId
                company {
                  id
                  updatedAt
                  name
                }
              }
            }
            totalCount
          }
        }
      `,
      variables: { filter: { company: { name: { eq: 'Acme' } } } },
    };
    const company = {
      __typename: 'Company',
      id: companyId,
      name: 'Acme',
      updatedAt,
    };
    const people = generateMockRecordConnection({
      objectNameSingular: 'person',
      records: [
        { ...person, company },
        { ...person, id: 'moved', company, companyId: 'other' },
      ],
    });
    cache.writeQuery({ ...query, data: { people } });
    cache.modify({
      id: cache.identify(company),
      fields: { name: () => 'Other' },
    });
    triggerUpdateRelatedQueriesOptimisticEffect({
      cache,
      objectMetadataItems,
      objectNameSingular: 'company',
      recordsBeforeUpdate: [company],
    });
    expect(cache.readQuery(query)).toMatchObject({
      people: { edges: [{ node: { id: 'moved' } }], totalCount: 1 },
    });
  });
});
